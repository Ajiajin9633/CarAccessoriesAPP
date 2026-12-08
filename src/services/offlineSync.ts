import { Bill, BillItem, CarWashService, Product } from '../types';
import { billingApi, productsApi, carWashApi, getApiHost } from './api';

export interface CreateBillPayload {
  customerName: string;
  customerPhone: string;
  vehicleNumber?: string;
  customerAddress?: string;
  staffName?: string;
  staffId?: string;
  discountPercentage: number;
  gstPercentage: number;
  paymentMode: string;
  notes?: string;
  items: {
    productId?: number;
    carWashServiceId?: number;
    itemType: string;
    itemName: string;
    unitPrice: number;
    quantity: number;
  }[];
  offlineBillNumber?: string;
  offlineCreatedAt?: string;
  serviceSlotId?: number;
  serviceSlotName?: string;
  serviceBookingDate?: string;
  amountPaid?: number;
}

export interface PendingOfflineBill {
  id: string;
  billNumber: string;
  createdAt: string;
  payload: CreateBillPayload;
  billResult: Bill;
}

export interface SyncState {
  isOnline: boolean;
  isSyncing: boolean;
  pendingCount: number;
  syncProgressPct: number; // 0 - 100
  lastSyncTime: string | null;
}

const STORAGE_KEYS = {
  PRODUCTS_CACHE: 'autogear_cached_products',
  WASH_CACHE: 'autogear_cached_wash',
  PENDING_BILLS: 'autogear_offline_bills',
  OFFLINE_SEQ: 'autogear_offline_bill_seq',
  LAST_SYNC: 'autogear_last_sync_time',
};

class OfflineSyncService {
  private isOnlineStatus: boolean = navigator.onLine;
  private isSyncingStatus: boolean = false;
  private syncProgressPctStatus: number = 100;
  private listeners: ((state: SyncState) => void)[] = [];
  private healthCheckInterval: any = null;

  constructor() {
    // Listen to standard browser/Electron online/offline events
    window.addEventListener('online', () => {
      this.checkConnectivity();
    });
    window.addEventListener('offline', () => {
      this.isOnlineStatus = false;
      this.notifyListeners();
    });

    // Start background health check every 10 seconds
    this.startHeartbeat();

    // Initial check on startup
    this.checkConnectivity();
  }

  public subscribe(listener: (state: SyncState) => void): () => void {
    this.listeners.push(listener);
    listener(this.getState());
    return () => {
      this.listeners = this.listeners.filter((l) => l !== listener);
    };
  }

  public getState(): SyncState {
    const pending = this.getPendingBills();
    return {
      isOnline: this.isOnlineStatus,
      isSyncing: this.isSyncingStatus,
      pendingCount: pending.length,
      syncProgressPct: pending.length === 0 ? 100 : this.syncProgressPctStatus,
      lastSyncTime: localStorage.getItem(STORAGE_KEYS.LAST_SYNC),
    };
  }

  public isOnline(): boolean {
    return this.isOnlineStatus;
  }

  private notifyListeners() {
    const state = this.getState();
    this.listeners.forEach((l) => l(state));
  }

  public startHeartbeat() {
    if (this.healthCheckInterval) clearInterval(this.healthCheckInterval);
    this.healthCheckInterval = setInterval(() => {
      this.checkConnectivity();
    }, 12000);
  }

  public async checkConnectivity(): Promise<boolean> {
    try {
      // Public health endpoint: answers without a login, so the indicator stays correct
      const response = await fetch(`${getApiHost()}/api/health`, {
        method: 'GET',
        headers: { 'Cache-Control': 'no-cache' },
      });

      if (response.ok) {
        const wasOffline = !this.isOnlineStatus;
        this.isOnlineStatus = true;
        this.notifyListeners();

        // If we just recovered from offline or have pending bills, auto-sync!
        if (wasOffline || this.getPendingBills().length > 0) {
          this.syncPendingBills();
        }
        return true;
      } else {
        this.isOnlineStatus = false;
        this.notifyListeners();
        return false;
      }
    } catch {
      this.isOnlineStatus = false;
      this.notifyListeners();
      return false;
    }
  }

  // Caching product catalog for offline lookups
  public cacheCatalog(products: Product[], washServices: CarWashService[]) {
    try {
      localStorage.setItem(
        STORAGE_KEYS.PRODUCTS_CACHE,
        JSON.stringify(products),
      );
      localStorage.setItem(
        STORAGE_KEYS.WASH_CACHE,
        JSON.stringify(washServices),
      );
    } catch (e) {
      console.warn('Could not cache catalog locally:', e);
    }
  }

  public getCachedCatalog(): {
    products: Product[];
    washServices: CarWashService[];
  } {
    try {
      const prodsStr = localStorage.getItem(STORAGE_KEYS.PRODUCTS_CACHE);
      const washStr = localStorage.getItem(STORAGE_KEYS.WASH_CACHE);
      return {
        products: prodsStr ? JSON.parse(prodsStr) : [],
        washServices: washStr ? JSON.parse(washStr) : [],
      };
    } catch {
      return { products: [], washServices: [] };
    }
  }

  public getPendingBills(): PendingOfflineBill[] {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.PENDING_BILLS);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  }

  private savePendingBills(bills: PendingOfflineBill[]) {
    localStorage.setItem(STORAGE_KEYS.PENDING_BILLS, JSON.stringify(bills));
    this.notifyListeners();
  }

  // Generate Bill Offline and queue for background sync
  public saveOfflineBill(payload: CreateBillPayload): Bill {
    // Validate local stock: prevent billing out-of-stock items
    const cached = this.getCachedCatalog();
    for (const it of payload.items) {
      if (it.productId && it.itemType !== 'CarWash') {
        const prod = cached.products.find((p) => p.id === it.productId);
        if (prod) {
          if (prod.stockQuantity <= 0) {
            throw new Error(
              `Cannot generate bill: '${it.itemName}' is out of stock (0 available).`,
            );
          }
          if (prod.stockQuantity < it.quantity) {
            throw new Error(
              `Cannot generate bill: '${it.itemName}' has insufficient stock. Available: ${prod.stockQuantity}, Requested: ${it.quantity}.`,
            );
          }
        }
      }
    }

    // Generate sequential offline bill number
    const seq =
      parseInt(localStorage.getItem(STORAGE_KEYS.OFFLINE_SEQ) || '100', 10) + 1;
    localStorage.setItem(STORAGE_KEYS.OFFLINE_SEQ, seq.toString());

    const now = new Date();
    const dateStr = now.toISOString().slice(2, 10).replace(/-/g, '');
    const billNumber = `AG-OFF-${dateStr}-${String(seq).padStart(4, '0')}`;
    const createdAt = now.toISOString();

    // Calculate totals locally
    const subTotal = payload.items.reduce(
      (sum, item) => sum + item.unitPrice * item.quantity,
      0,
    );
    const discountAmount = Math.round(
      subTotal * (payload.discountPercentage / 100),
    );
    const afterDiscount = subTotal - discountAmount;
    const gstRate = payload.gstPercentage > 0 ? payload.gstPercentage : 18;
    const gstAmount = Math.round(afterDiscount * (gstRate / 100));
    const totalAmount = afterDiscount + gstAmount;

    // Constructed Bill model
    const billResult: Bill = {
      id: Date.now(), // Local client ID
      billNumber,
      customerId: undefined,
      customerName: payload.customerName.trim(),
      customerPhone: payload.customerPhone.trim(),
      vehicleNumber: payload.vehicleNumber?.trim(),
      customerAddress: payload.customerAddress?.trim(),
      staffName: payload.staffName || 'Staff',
      staffId: payload.staffId,
      serviceSlotId: payload.serviceSlotId,
      serviceSlotName: payload.serviceSlotName,
      serviceBookingDate: payload.serviceBookingDate,
      subTotal,
      discountPercentage: payload.discountPercentage,
      discountAmount,
      gstPercentage: gstRate,
      gstAmount,
      totalAmount,
      paymentMode: payload.paymentMode as any,
      amountPaid:
        payload.amountPaid !== undefined
          ? Math.min(payload.amountPaid, totalAmount)
          : totalAmount,
      paymentStatus:
        payload.amountPaid === undefined || payload.amountPaid >= totalAmount
          ? 'Paid'
          : payload.amountPaid > 0
            ? 'PartlyPaid'
            : 'Credit',
      notes: payload.notes
        ? `${payload.notes} (Generated Offline)`
        : '(Generated Offline)',
      createdAt,
      items: payload.items.map((it, idx) => ({
        id: Date.now() + idx,
        billId: Date.now(),
        productId: it.productId,
        carWashServiceId: it.carWashServiceId,
        itemType: it.itemType,
        itemName: it.itemName,
        unitPrice: it.unitPrice,
        quantity: it.quantity,
        totalPrice: it.unitPrice * it.quantity,
      })) as BillItem[],
    };

    // Attach offline details to payload for server preservation
    const offlinePayload: CreateBillPayload = {
      ...payload,
      offlineBillNumber: billNumber,
      offlineCreatedAt: createdAt,
    };

    const pendingItem: PendingOfflineBill = {
      id: billNumber,
      billNumber,
      createdAt,
      payload: offlinePayload,
      billResult,
    };

    const currentBills = this.getPendingBills();
    currentBills.push(pendingItem);
    this.savePendingBills(currentBills);

    // Deduct stock in local cache so subsequent offline bills reflect quantity
    this.updateLocalStock(payload.items);

    return billResult;
  }

  private updateLocalStock(items: { productId?: number; quantity: number }[]) {
    try {
      const cached = this.getCachedCatalog();
      if (!cached.products || cached.products.length === 0) return;

      items.forEach((it) => {
        if (it.productId) {
          const prod = cached.products.find((p) => p.id === it.productId);
          if (prod) {
            prod.stockQuantity = Math.max(0, prod.stockQuantity - it.quantity);
          }
        }
      });
      localStorage.setItem(
        STORAGE_KEYS.PRODUCTS_CACHE,
        JSON.stringify(cached.products),
      );
    } catch (e) {
      console.warn('Error adjusting local stock cache:', e);
    }
  }

  // Automatic or Manual Sync to SQL Server via API
  public async syncPendingBills(): Promise<void> {
    if (this.isSyncingStatus) return;

    const pending = this.getPendingBills();
    if (pending.length === 0) {
      this.syncProgressPctStatus = 100;
      this.notifyListeners();
      return;
    }

    this.isSyncingStatus = true;
    this.syncProgressPctStatus = 0;
    this.notifyListeners();

    const totalToSync = pending.length;
    let syncedCount = 0;
    const remainingBills: PendingOfflineBill[] = [];

    for (const bill of pending) {
      try {
        await billingApi.createBill({
          customerName: bill.payload.customerName,
          customerPhone: bill.payload.customerPhone,
          vehicleNumber: bill.payload.vehicleNumber,
          customerAddress: bill.payload.customerAddress,
          staffName: bill.payload.staffName,
          staffId: bill.payload.staffId,
          discountPercentage: bill.payload.discountPercentage,
          gstPercentage: bill.payload.gstPercentage,
          paymentMode: bill.payload.paymentMode,
          notes: bill.payload.notes,
          items: bill.payload.items,
          offlineBillNumber: bill.payload.offlineBillNumber,
          offlineCreatedAt: bill.payload.offlineCreatedAt,
          serviceSlotId: bill.payload.serviceSlotId,
          serviceSlotName: bill.payload.serviceSlotName,
          serviceBookingDate: bill.payload.serviceBookingDate,
          amountPaid: bill.payload.amountPaid,
        });

        syncedCount++;
        this.syncProgressPctStatus = Math.round(
          (syncedCount / totalToSync) * 100,
        );
        this.notifyListeners();
      } catch (err) {
        console.error(
          `Failed to sync bill ${bill.billNumber} to SQL Server:`,
          err,
        );
        // Keep in queue for next retry
        remainingBills.push(bill);
      }
    }

    this.savePendingBills(remainingBills);
    this.isSyncingStatus = false;
    this.syncProgressPctStatus =
      remainingBills.length === 0
        ? 100
        : Math.round((syncedCount / totalToSync) * 100);

    localStorage.setItem(
      STORAGE_KEYS.LAST_SYNC,
      new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    );

    // Refresh catalog cache from SQL Server
    try {
      const [prods, wash] = await Promise.all([
        productsApi.getAll(),
        carWashApi.getAll(),
      ]);
      this.cacheCatalog(prods, wash);
    } catch {
      // ignore
    }

    this.notifyListeners();
  }
}

export const offlineSync = new OfflineSyncService();
