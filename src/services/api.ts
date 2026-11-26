import {
  Bill,
  CarWashService,
  Customer,
  CustomerLookupResult,
  DashboardReport,
  Product,
  StaffUser,
  StockMovement,
} from '../types';

const API_BASE = 'http://localhost:5097/api';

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

  const response = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers,
  });

  if (!response.ok) {
    const errorText = await response.text();
    let message = errorText;
    try {
      const parsed = JSON.parse(errorText);
      message = parsed.message || parsed.title || errorText;
    } catch {
      // raw text
    }
    throw new Error(message || `Request failed with status ${response.status}`);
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
    }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ phoneNumber, password }),
    }),

  getStaff: () => request<StaffUser[]>('/auth/staff'),

  createStaff: (data: { name: string; phoneNumber: string; role: string }) =>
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

// Products & Rate Master API
export const productsApi = {
  getAll: (category?: string, itemType?: string) => {
    const params = new URLSearchParams();
    if (category && category !== 'All') params.append('category', category);
    if (itemType) params.append('itemType', itemType);
    const qs = params.toString() ? `?${params.toString()}` : '';
    return request<Product[]>(`/products${qs}`);
  },

  create: (data: Partial<Product>) =>
    request<Product>('/products', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  update: (id: number, data: Partial<Product>) =>
    request<Product>(`/products/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),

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
  }) =>
    request<Bill>('/billing', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  getBills: (limit = 100) => request<Bill[]>(`/billing?limit=${limit}`),
  getBillById: (id: number) => request<Bill>(`/billing/${id}`),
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
export const reportsApi = {
  getDashboard: () => request<DashboardReport>('/reports/dashboard'),
};
