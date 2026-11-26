export type Role = 'Admin' | 'Manager' | 'Staff';

export interface UserSession {
  token: string;
  fullName: string;
  phoneNumber: string;
  role: Role;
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
  subTotal: number;
  discountPercentage: number;
  discountAmount: number;
  gstPercentage: number;
  gstAmount: number;
  totalAmount: number;
  paymentMode: 'Cash' | 'UPI' | 'Card' | 'Online';
  paymentStatus: string;
  notes?: string;
  createdAt: string;
  items: BillItem[];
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
  subTotal: number;
  discountAmount: number;
  gstAmount: number;
  totalAmount: number;
  paymentMode: string;
  createdAt: string;
  itemsCount: number;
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
}
