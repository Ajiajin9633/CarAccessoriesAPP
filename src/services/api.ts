import {
  Bill,
  CarWashService,
  Customer,
  CustomerLookupResult,
  DashboardReport,
  Product,
  ServiceSlot,
  ServiceSlotBooking,
  SlotAvailability,
  StaffUser,
  StockMovement,
  Vendor,
  PurchaseOrder,
  UploadResponse,
  ShopSettings,
} from '../types';

// ---------------------------------------------------------------------------
// Shop server address. Saved per computer in Settings (or on the login screen),
// so a second billing counter can point at the server PC.
// ---------------------------------------------------------------------------
const SERVER_URL_KEY = 'autogear_server_url';
export const DEFAULT_API_HOST = 'http://localhost:5097';

export function normalizeServerUrl(url: string): string {
  let clean = url.trim().replace(/\/+$/, '');
  if (clean && !/^https?:\/\//i.test(clean)) clean = `http://${clean}`;
  return clean.replace(/\/api$/i, '');
}

export function getApiHost(): string {
  return localStorage.getItem(SERVER_URL_KEY) || DEFAULT_API_HOST;
}

export function setApiHost(url: string) {
  const clean = normalizeServerUrl(url);
  if (!clean || clean === DEFAULT_API_HOST) {
    localStorage.removeItem(SERVER_URL_KEY);
  } else {
    localStorage.setItem(SERVER_URL_KEY, clean);
  }
}

const apiBase = () => `${getApiHost()}/api`;

/** Checks that a shop server answers at the given address (defaults to the saved one). */
export async function testServerConnection(
  url?: string,
): Promise<{ ok: boolean; message: string }> {
  const host = url ? normalizeServerUrl(url) : getApiHost();
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const res = await fetch(`${host}/api/health`, {
      signal: controller.signal,
      headers: { 'Cache-Control': 'no-cache' },
    });
    clearTimeout(timer);
    if (res.ok) return { ok: true, message: 'Connected to the shop server.' };
    return {
      ok: false,
      message: `A server answered at ${host}, but it is not the AutoGear server (or it needs updating).`,
    };
  } catch {
    return {
      ok: false,
      message: `No answer from ${host}. Check the address, and that the server PC is on.`,
    };
  }
}

export function getFullImageUrl(path?: string): string {
  if (!path) return '';
  const host = getApiHost();
  if (
    path.startsWith('data:') ||
    path.startsWith('http://') ||
    path.startsWith('https://')
  ) {
    return path;
  }
  const normalized = path.replace(/\\/g, '/');
  const uploadIndex = normalized.toLowerCase().indexOf('/uploads/');
  if (uploadIndex !== -1) {
    return `${host}${normalized.substring(uploadIndex)}`;
  }
  if (path.startsWith('/')) {
    return `${host}${path}`;
  }
  return `${host}/${path}`;
}

// ---------------------------------------------------------------------------
// Errors
// ---------------------------------------------------------------------------
/**
 * Every failed request throws an ApiError.
 * - isNetworkError: the server could not be reached at all (status 0). Billing uses
 *   this to save the bill offline instead of losing it.
 * - status: the HTTP status for answers from the server (400, 403, ...).
 */
export class ApiError extends Error {
  status: number;
  isNetworkError: boolean;

  constructor(message: string, status: number, isNetworkError = false) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.isNetworkError = isNetworkError;
  }
}

/** Fired when the server says the login is no longer valid; App returns to the login screen. */
export const SESSION_EXPIRED_EVENT = 'autogear:session-expired';

async function request<T>(
  endpoint: string,
  options: RequestInit = {},
): Promise<T> {
  const token = localStorage.getItem('autogear_token');
  const headers: HeadersInit = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };

  let response: Response;
  try {
    response = await fetch(`${apiBase()}${endpoint}`, {
      ...options,
      headers,
    });
  } catch {
    // fetch only rejects when no answer came back at all (server off, wrong address, no network)
    throw new ApiError(
      "Can't reach the shop server. Check that the server PC is on, then try again.",
      0,
      true,
    );
  }

  if (!response.ok) {
    const errorText = await response.text();
    let message = errorText;
    try {
      const parsed = JSON.parse(errorText);
      message = parsed.message || parsed.title || errorText;
    } catch {
      // raw text
    }

    if (response.status === 401 && !endpoint.startsWith('/auth/login')) {
      window.dispatchEvent(new CustomEvent(SESSION_EXPIRED_EVENT));
      message = 'Your sign-in has expired. Please sign in again.';
    } else if (response.status === 403) {
      message =
        "You don't have permission to do this. Ask a manager or the owner.";
    }

    throw new ApiError(
      message || `Something went wrong (error ${response.status}).`,
      response.status,
    );
  }

  const text = await response.text();
  return text ? JSON.parse(text) : ({} as T);
}

// Auth API
export const authApi = {
  login: (phoneNumber: string, password: string) =>
    request<{
      success: boolean;
      message: string;
      token: string;
      fullName: string;
      phoneNumber: string;
      role: 'Admin' | 'Manager' | 'Staff';
      mustChangePassword?: boolean;
    }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ phoneNumber, password }),
    }),

  getStaff: () => request<StaffUser[]>('/auth/staff'),

  changePassword: (currentPassword: string, newPassword: string) =>
    request<{ success: boolean; message: string }>('/auth/change-password', {
      method: 'POST',
      body: JSON.stringify({ currentPassword, newPassword }),
    }),

  resetPassword: (id: string, newPassword: string) =>
    request<{ success: boolean; message: string }>(
      `/auth/staff/${id}/reset-password`,
      {
        method: 'POST',
        body: JSON.stringify({ newPassword }),
      },
    ),

  createStaff: (data: {
    name: string;
    phoneNumber: string;
    role: string;
    password: string;
  }) =>
    request<{ success: boolean; message: string }>('/auth/staff', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  toggleStatus: (id: string) =>
    request<{ success: boolean; isActive: boolean }>(
      `/auth/staff/${id}/toggle-status`,
      {
        method: 'PUT',
      },
    ),
};

// Customer Lookup API
export const customersApi = {
  lookup: (phone: string) =>
    request<CustomerLookupResult>(
      `/customers/lookup?phone=${encodeURIComponent(phone)}`,
    ),
  getAll: (search?: string) => {
    const qs = search ? `?search=${encodeURIComponent(search)}` : '';
    return request<Customer[]>(`/customers${qs}`);
  },
};

// Product Normalizer for Multi-Image Support
const normalizeProduct = (p: Product): Product => {
  let images: string[] = [];
  if (p.imageUrlsJson) {
    try {
      const parsed = JSON.parse(p.imageUrlsJson);
      if (Array.isArray(parsed)) images = parsed;
    } catch {
      // ignore
    }
  }
  if (images.length === 0 && p.imageUrl) {
    images = [p.imageUrl];
  }
  return {
    ...p,
    imageUrl: p.imageUrl || images[0] || undefined,
    imageUrls: images,
  };
};

// Products & Rate Master API
export const productsApi = {
  getAll: async (category?: string, itemType?: string) => {
    const params = new URLSearchParams();
    if (category && category !== 'All') params.append('category', category);
    if (itemType) params.append('itemType', itemType);
    const qs = params.toString() ? `?${params.toString()}` : '';
    const prods = await request<Product[]>(`/products${qs}`);
    return prods.map(normalizeProduct);
  },

  getById: async (id: number) => {
    const prod = await request<Product>(`/products/${id}`);
    return normalizeProduct(prod);
  },

  create: (data: Partial<Product>) => {
    const payload = {
      ...data,
      imageUrl: data.imageUrl || (data.imageUrls && data.imageUrls[0]) || null,
      imageUrlsJson: data.imageUrls
        ? JSON.stringify(data.imageUrls)
        : data.imageUrl
          ? JSON.stringify([data.imageUrl])
          : null,
    };
    return request<Product>('/products', {
      method: 'POST',
      body: JSON.stringify(payload),
    }).then(normalizeProduct);
  },

  update: (id: number, data: Partial<Product>) => {
    const payload = {
      ...data,
      imageUrl: data.imageUrl || (data.imageUrls && data.imageUrls[0]) || null,
      imageUrlsJson: data.imageUrls
        ? JSON.stringify(data.imageUrls)
        : data.imageUrl
          ? JSON.stringify([data.imageUrl])
          : null,
    };
    return request<Product>(`/products/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }).then(normalizeProduct);
  },

  delete: (id: number) =>
    request<{ message: string }>(`/products/${id}`, {
      method: 'DELETE',
    }),
};

// Car Wash Master API
export const carWashApi = {
  getAll: (vehicleType?: string) => {
    const qs =
      vehicleType && vehicleType !== 'All'
        ? `?vehicleType=${encodeURIComponent(vehicleType)}`
        : '';
    return request<CarWashService[]>(`/carwashservices${qs}`);
  },

  create: (data: Partial<CarWashService>) =>
    request<CarWashService>('/carwashservices', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  update: (id: number, data: Partial<CarWashService>) =>
    request<CarWashService>(`/carwashservices/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),

  delete: (id: number) =>
    request<{ message: string }>(`/carwashservices/${id}`, {
      method: 'DELETE',
    }),
};

// Billing / POS API
export const billingApi = {
  createBill: (data: {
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
  }) =>
    request<Bill>('/billing', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  getBills: (limit = 100) => request<Bill[]>(`/billing?limit=${limit}`),
  getBillById: (id: number) => request<Bill>(`/billing/${id}`),

  cancelBill: (id: number, reason: string) =>
    request<Bill>(`/billing/${id}/cancel`, {
      method: 'POST',
      body: JSON.stringify({ reason }),
    }),

  returnItems: (
    id: number,
    items: { billItemId: number; quantity: number }[],
    reason: string,
  ) =>
    request<Bill>(`/billing/${id}/return`, {
      method: 'POST',
      body: JSON.stringify({ items, reason }),
    }),

  recordPayment: (id: number, amount: number, paymentMode?: string) =>
    request<Bill>(`/billing/${id}/payment`, {
      method: 'POST',
      body: JSON.stringify({ amount, paymentMode }),
    }),
};

// Shop settings (invoice details, default GST)
export const settingsApi = {
  get: () => request<ShopSettings>('/settings'),
  update: (data: Omit<ShopSettings, 'id' | 'updatedAt'>) =>
    request<ShopSettings>('/settings', {
      method: 'PUT',
      body: JSON.stringify(data),
    }),
};

// Inventory API
export const inventoryApi = {
  getInventory: () => request<Product[]>('/inventory'),
  addStock: (data: {
    productId: number;
    quantityToAdd: number;
    remarks?: string;
  }) =>
    request<{ success: boolean; newStock: number; message: string }>(
      '/inventory/stock-in',
      {
        method: 'POST',
        body: JSON.stringify(data),
      },
    ),
  getMovements: (limit = 50) =>
    request<StockMovement[]>(`/inventory/movements?limit=${limit}`),
};

// Reports API
export interface DashboardFilterParams {
  startDate?: string;
  endDate?: string;
  paymentMode?: string;
  staffName?: string;
  search?: string;
}

export const reportsApi = {
  getDashboard: (filters?: DashboardFilterParams) => {
    const params = new URLSearchParams();
    if (filters?.startDate) params.append('startDate', filters.startDate);
    if (filters?.endDate) params.append('endDate', filters.endDate);
    if (filters?.paymentMode && filters.paymentMode !== 'All') {
      params.append('paymentMode', filters.paymentMode);
    }
    if (filters?.staffName && filters.staffName !== 'All') {
      params.append('staffName', filters.staffName);
    }
    if (filters?.search && filters.search.trim()) {
      params.append('search', filters.search.trim());
    }
    const qs = params.toString() ? `?${params.toString()}` : '';
    return request<DashboardReport>(`/reports/dashboard${qs}`);
  },
};

// Car Wash Service Slots & Bay Capacity Master API
export const serviceSlotsApi = {
  getAll: () => request<ServiceSlot[]>('/serviceslots'),
  getAvailability: (date?: string) => {
    const qs = date ? `?date=${encodeURIComponent(date)}` : '';
    return request<SlotAvailability[]>(`/serviceslots/availability${qs}`);
  },
  getBookings: (date?: string) => {
    const qs = date ? `?date=${encodeURIComponent(date)}` : '';
    return request<ServiceSlotBooking[]>(`/serviceslots/bookings${qs}`);
  },
  create: (data: Partial<ServiceSlot>) =>
    request<ServiceSlot>('/serviceslots', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  update: (id: number, data: Partial<ServiceSlot>) =>
    request<ServiceSlot>(`/serviceslots/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),
  delete: (id: number) =>
    request<{ message: string }>(`/serviceslots/${id}`, {
      method: 'DELETE',
    }),
  updateBookingStatus: (id: number, status: string) =>
    request<{ message: string }>(`/serviceslots/bookings/${id}/status`, {
      method: 'PUT',
      body: JSON.stringify(status),
    }),
};

// Uploads API - saves folder-wise to C:\CarAccessories\Uploads\Products or UsedCars
export const uploadsApi = {
  uploadBase64: (
    base64Data: string,
    folderType: 'Products' | 'UsedCars',
    fileName?: string,
  ) =>
    request<UploadResponse>('/uploads/base64', {
      method: 'POST',
      body: JSON.stringify({ base64Data, folderType, fileName }),
    }),
};

// Vendors Master API
export const vendorsApi = {
  getAll: (search?: string) => {
    const qs = search ? `?search=${encodeURIComponent(search)}` : '';
    return request<Vendor[]>(`/vendors${qs}`);
  },
  getById: (id: number) => request<Vendor>(`/vendors/${id}`),
  create: (data: Partial<Vendor>) =>
    request<Vendor>('/vendors', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  update: (id: number, data: Partial<Vendor>) =>
    request<Vendor>(`/vendors/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),
  delete: (id: number) =>
    request<{ message: string }>(`/vendors/${id}`, {
      method: 'DELETE',
    }),
};

// Purchase Orders API: orders start as "Ordered"; stock is added when goods are received
export const purchaseOrdersApi = {
  getAll: (status?: string, vendorId?: number) => {
    const params = new URLSearchParams();
    if (status && status !== 'All') params.append('status', status);
    if (vendorId) params.append('vendorId', vendorId.toString());
    const qs = params.toString() ? `?${params.toString()}` : '';
    return request<PurchaseOrder[]>(`/purchaseorders${qs}`);
  },
  getById: (id: number) => request<PurchaseOrder>(`/purchaseorders/${id}`),
  create: (data: {
    vendorId: number;
    orderDate: string;
    notes?: string;
    staffName?: string;
    shippingCharges?: number;
    otherCharges?: number;
    discountAmount?: number;
    items: {
      productId?: number;
      itemName: string;
      itemType: string;
      quantity: number;
      unitCostPrice: number;
      newSellingPrice?: number;
    }[];
    receiveNow?: boolean;
  }) =>
    request<PurchaseOrder>('/purchaseorders', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  /** items omitted = receive everything still outstanding */
  receive: (id: number, items?: { itemId: number; quantity: number }[]) =>
    request<PurchaseOrder>(`/purchaseorders/${id}/receive`, {
      method: 'POST',
      body: JSON.stringify({ items: items ?? null }),
    }),

  cancel: (id: number) =>
    request<PurchaseOrder>(`/purchaseorders/${id}/cancel`, {
      method: 'POST',
    }),

  recordPayment: (id: number, amount: number) =>
    request<PurchaseOrder>(`/purchaseorders/${id}/payment`, {
      method: 'POST',
      body: JSON.stringify({ amount }),
    }),
};
