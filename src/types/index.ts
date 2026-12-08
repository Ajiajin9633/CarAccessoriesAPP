export type Role = 'Admin' | 'Manager' | 'Staff';

export interface UserSession {
  token: string;
  fullName: string;
  phoneNumber: string;
  role: Role;
  /** Server says this person must pick a new password before using the app */
  mustChangePassword?: boolean;
}

export interface Product {
  id: number;
  name: string;
  category: string;
  itemType: 'Accessory' | 'UsedCar';
  price: number;
  costPrice: number;
  stockQuantity: number;
  minStockAlert: number;
  imageUrl?: string;
  imageUrlsJson?: string;
  imageUrls?: string[];
  description?: string;
  brand?: string;
  isActive: boolean;
  createdAt?: string;
}

export interface CarWashService {
  id: number;
  name: string;
  vehicleType: 'Hatchback' | 'Sedan' | 'SUV/MUV' | 'Luxury';
  price: number;
  estimatedDurationMinutes: number;
  description?: string;
  isActive: boolean;
}

export interface Customer {
  id: number;
  name: string;
  phoneNumber: string;
  vehicleNumber?: string;
  vehicleModel?: string;
  address?: string;
  totalVisits: number;
  totalSpent: number;
  createdAt?: string;
  lastVisitAt?: string;
}

export interface CustomerLookupResult {
  exists: boolean;
  id?: number;
  name: string;
  phoneNumber: string;
  vehicleNumber?: string;
  vehicleModel?: string;
  address?: string;
  totalVisits: number;
  totalSpent: number;
  lastVisitAt?: string;
}

export interface CartItem {
  productId?: number;
  carWashServiceId?: number;
  itemType: 'Product' | 'CarWash' | 'UsedCar';
  name: string;
  unitPrice: number;
  quantity: number;
  category?: string;
  imageUrl?: string;
}

export interface BillItem {
  id: number;
  billId: number;
  productId?: number;
  carWashServiceId?: number;
  itemType: string;
  itemName: string;
  unitPrice: number;
  quantity: number;
  totalPrice: number;
  returnedQuantity?: number;
}

export interface Bill {
  id: number;
  billNumber: string;
  customerId?: number;
  customerName: string;
  customerPhone: string;
  vehicleNumber?: string;
  customerAddress?: string;
  staffName: string;
  staffId?: string;
  serviceSlotId?: number;
  serviceSlotName?: string;
  serviceBookingDate?: string;
  subTotal: number;
  discountPercentage: number;
  discountAmount: number;
  gstPercentage: number;
  gstAmount: number;
  totalAmount: number;
  paymentMode: 'Cash' | 'UPI' | 'Card' | 'Online';
  paymentStatus: string; // Paid | PartlyPaid | Credit
  amountPaid?: number;
  refundedAmount?: number;
  status?: string; // Active | Cancelled
  cancelledAt?: string;
  cancelledBy?: string;
  cancelReason?: string;
  notes?: string;
  createdAt: string;
  items: BillItem[];
}

export interface ShopSettings {
  id?: number;
  shopName: string;
  tagline?: string;
  address?: string;
  phone?: string;
  email?: string;
  gstin?: string;
  defaultGstPercentage: number;
  invoiceFooter?: string;
  updatedAt?: string;
}

export interface StaffUser {
  id: string;
  fullName: string;
  phoneNumber: string;
  role: Role;
  isActive: boolean;
  createdAt: string;
}

export interface StockMovement {
  id: number;
  productId: number;
  product?: Product;
  quantityChanged: number;
  movementType: string;
  remarks?: string;
  createdByStaff?: string;
  createdAt: string;
}

export interface RecentBillSummary {
  id: number;
  billNumber: string;
  customerName: string;
  customerPhone: string;
  vehicleNumber?: string;
  customerAddress?: string;
  staffName: string;
  staffId?: string;
  serviceSlotId?: number;
  serviceSlotName?: string;
  serviceBookingDate?: string;
  subTotal: number;
  discountAmount: number;
  gstAmount: number;
  totalAmount: number;
  paymentMode: string;
  createdAt: string;
  itemsCount: number;
  status?: string;
  paymentStatus?: string;
  amountPaid?: number;
  refundedAmount?: number;
}

export interface StaffSalesSummary {
  staffName: string;
  invoicesCount: number;
  totalBilled: number;
  avgInvoiceValue: number;
}

export interface DashboardReport {
  totalRevenue: number;
  totalBillsCount: number;
  accessoriesRevenue: number;
  carWashRevenue: number;
  usedCarsRevenue: number;
  totalStockUnits: number;
  lowStockAlertCount: number;
  totalDiscountsGiven: number;
  totalGstCollected: number;
  totalCustomersCount: number;
  salesByCategory: { category: string; amount: number; itemsCount: number }[];
  topSellingItems: {
    itemName: string;
    quantitySold: number;
    totalRevenue: number;
  }[];
  recentBills: RecentBillSummary[];
  staffSales?: StaffSalesSummary[];
  availableStaff?: string[];
}

export interface ServiceSlot {
  id: number;
  slotName: string;
  startTime: string;
  endTime: string;
  capacity: number;
  isActive: boolean;
  createdAt: string;
}

export interface SlotAvailability {
  id: number;
  slotName: string;
  startTime: string;
  endTime: string;
  capacity: number;
  bookedCount: number;
  availableCount: number;
  isAvailable: boolean;
  isActive: boolean;
}

export interface ServiceSlotBooking {
  id: number;
  serviceSlotId: number;
  slotName: string;
  billId?: number;
  billNumber?: string;
  bookingDate: string;
  customerName: string;
  customerPhone: string;
  vehicleNumber?: string;
  serviceName: string;
  status: string;
  createdAt: string;
}

export interface Vendor {
  id: number;
  name: string;
  contactPerson?: string;
  phoneNumber: string;
  email?: string;
  address?: string;
  gstNumber?: string;
  isActive: boolean;
  createdAt?: string;
}

export interface PurchaseOrderItem {
  id?: number;
  purchaseOrderId?: number;
  productId?: number;
  itemName: string;
  itemType: string;
  quantity: number;
  unitCostPrice: number;
  newSellingPrice?: number;
  totalCost?: number;
  receivedQuantity?: number;
}

export interface PurchaseOrder {
  id: number;
  poNumber: string;
  vendorId: number;
  vendorName: string;
  orderDate: string;
  receivedDate?: string;
  status: string;
  subtotal?: number;
  shippingCharges?: number;
  otherCharges?: number;
  discountAmount?: number;
  totalAmount: number;
  notes?: string;
  createdByStaff: string;
  stockAdded: boolean;
  paymentStatus?: string; // Unpaid | PartlyPaid | Paid
  amountPaid?: number;
  createdAt?: string;
  items: PurchaseOrderItem[];
}

export interface UploadResponse {
  url: string;
  diskPath: string;
  fileName: string;
  sizeBytes: number;
}
