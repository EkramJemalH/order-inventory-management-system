export const API_BASE =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1";

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  count?: number;
  message?: string;
  error?: string;
}

export async function apiFetch<T>(
  path: string,
  options?: RequestInit
): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(options?.headers || {}),
    },
    cache: "no-store",
  });

  const json = await res.json().catch(() => null);
  if (!res.ok || !json || json.success === false) {
    throw new Error(json?.error || `Request failed (${res.status})`);
  }
  return json.data as T;
}

export interface Product {
  id: string;
  sku: string;
  barcode?: string | null;
  name: string;
  description?: string | null;
  categoryId?: string | null;
  categoryName?: string | null;
  unitOfMeasure: string;
  retailPrice: string;
  defaultWholesalePrice: string;
  costPrice: string;
  minStockThreshold: number;
  status: "ACTIVE" | "ARCHIVED";
  isTaxable: boolean;
  taxRate: string;
  goodPhysicalStock: number;
  reservedStock: number;
  damagedStock: number;
  pendingInspectionStock: number;
  availableStock: number;
  inventoryAlert: "IN_STOCK" | "LOW_STOCK" | "OUT_OF_STOCK";
}

export interface Category {
  id: string;
  name: string;
  slug: string;
}

export interface Supplier {
  id: string;
  name: string;
  phone?: string | null;
  email?: string | null;
}

export interface Customer {
  id: string;
  name: string;
  phone?: string | null;
  customerType?: string;
}

export interface StockReceipt {
  id: string;
  receiptNumber: string;
  supplierId: string;
  supplierName?: string | null;
  totalCost: string;
  receiptDate: string;
  notes?: string | null;
}

export interface Order {
  id: string;
  orderNumber: string;
  customerId?: string | null;
  customerName?: string | null;
  orderType: "IN_STORE" | "DELIVERY";
  status: string;
  paymentStatus: "UNPAID" | "PARTIALLY_PAID" | "PAID";
  fulfilmentStatus: string;
  subtotalAmount: string;
  taxAmount: string;
  discountAmount: string;
  totalAmount: string;
  outstandingBalance: string;
  createdAt: string;
}

export interface OrderDetail {
  id: string;
  orderNumber: string;
  orderType: "IN_STORE" | "DELIVERY";
  status: string;
  paymentStatus: "UNPAID" | "PARTIALLY_PAID" | "PAID";
  fulfilmentStatus: string;
  totalAmount: string;
  outstandingBalance: string;
  items: Array<{
    id: string;
    productId: string;
    productName: string;
    quantity: number;
    unitPrice: string;
    lineSubtotal: string;
  }>;
  payments: Array<{
    id: string;
    amount: string;
    method: string;
    status: string;
    paidAt: string;
  }>;
}

export interface ReturnRequest {
  id: string;
  returnNumber: string;
  orderId: string;
  orderNumber?: string | null;
  status: "REQUESTED" | "INSPECTED" | "REFUNDED" | "CLOSED";
  requestedAt: string;
  notes?: string | null;
}

export interface ReturnDetail extends ReturnRequest {
  items: Array<{
    id: string;
    orderItemId: string;
    productId: string;
    productName?: string | null;
    quantity: number;
    disposition: "PENDING_INSPECTION" | "RESTOCKED" | "DAMAGED_WRITE_OFF";
    reason: string;
    refundAmount?: string | null;
  }>;
}

export interface StockMovement {
  id: string;
  productId: string;
  productSku?: string | null;
  productName?: string | null;
  type: string;
  quantityDelta: number;
  physicalStockBefore: number;
  physicalStockAfter: number;
  referenceType?: string | null;
  referenceId?: string | null;
  reason?: string | null;
  createdAt: string;
}

export interface PaymentRecord {
  id: string;
  orderId: string;
  orderNumber?: string | null;
  amount: string;
  method: string;
  status: string;
  transactionReference?: string | null;
  notes?: string | null;
  paidAt: string;
}

export interface DashboardMetrics {
  salesRevenue: string;
  vatCollected: string;
  cashCollected: string;
  outstandingCredit: string;
  costOfGoodsSold: string;
  grossProfit: string;
  grossMarginPercent: string;
  ordersCount: number;
  lowStockAlertsCount: number;
}

export const api = {
  getDashboard: () => apiFetch<DashboardMetrics>("/reports/dashboard"),
  getProducts: (search?: string) =>
    apiFetch<Product[]>(search ? `/products?search=${encodeURIComponent(search)}` : "/products"),
  createProduct: (body: {
    sku: string;
    name: string;
    categoryId?: string | null;
    retailPrice: number;
    defaultWholesalePrice: number;
    costPrice?: number;
    minStockThreshold?: number;
    isTaxable?: boolean;
    taxRate?: number;
  }) => apiFetch<Product>("/products", { method: "POST", body: JSON.stringify(body) }),
  getCategories: () => apiFetch<Category[]>("/categories"),
  getSuppliers: () => apiFetch<Supplier[]>("/suppliers"),
  getCustomers: () => apiFetch<Customer[]>("/customers"),
  getReceipts: () => apiFetch<StockReceipt[]>("/inventory/receipts"),
  getMovements: () => apiFetch<StockMovement[]>("/inventory/movements"),
  adjustStock: (body: { productId: string; quantityDelta: number; reason: string }) =>
    apiFetch("/inventory/adjust", { method: "POST", body: JSON.stringify(body) }),
  createReceipt: (body: {
    receiptNumber: string;
    supplierId: string;
    notes?: string;
    items: Array<{
      productId: string;
      quantityReceived: number;
      damagedQuantityReceived?: number;
      unitCost: number;
    }>;
  }) => apiFetch("/inventory/receipts", { method: "POST", body: JSON.stringify(body) }),
  getOrders: () => apiFetch<Order[]>("/orders"),
  getOrder: (id: string) => apiFetch<OrderDetail>(`/orders/${id}`),
  createOrder: (body: {
    customerId?: string | null;
    orderType: "IN_STORE" | "DELIVERY";
    discountAmount?: number;
    initialPaymentAmount?: number;
    paymentMethod?: string;
    deliveryAddress?: string;
    notes?: string;
    items: Array<{ productId: string; quantity: number; unitPrice?: number }>;
  }) => apiFetch<Order>("/orders", { method: "POST", body: JSON.stringify(body) }),
  updateFulfilment: (id: string, status: "DISPATCHED" | "DELIVERED" | "HANDED_OVER") =>
    apiFetch(`/orders/${id}/fulfilment`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    }),
  cancelOrder: (id: string, reason?: string) =>
    apiFetch(`/orders/${id}/cancel`, {
      method: "POST",
      body: JSON.stringify({ reason }),
    }),
  getPayments: () => apiFetch<PaymentRecord[]>("/payments"),
  recordPayment: (body: {
    orderId: string;
    amount: number;
    method: string;
    transactionReference?: string;
    notes?: string;
  }) => apiFetch("/payments", { method: "POST", body: JSON.stringify(body) }),
  getReturns: () => apiFetch<ReturnRequest[]>("/returns"),
  getReturn: (id: string) => apiFetch<ReturnDetail>(`/returns/${id}`),
  createReturn: (body: {
    orderId: string;
    notes?: string;
    items: Array<{
      orderItemId: string;
      productId: string;
      quantity: number;
      reason: string;
    }>;
  }) => apiFetch("/returns", { method: "POST", body: JSON.stringify(body) }),
  inspectReturnItem: (
    returnId: string,
    body: {
      returnItemId: string;
      disposition: "RESTOCKED" | "DAMAGED_WRITE_OFF";
      conditionNotes?: string;
      refundAmount?: number;
    }
  ) =>
    apiFetch(`/returns/${returnId}/inspect`, {
      method: "POST",
      body: JSON.stringify(body),
    }),
  issueRefund: (
    returnId: string,
    body: { amount: number; method: string; notes?: string }
  ) =>
    apiFetch(`/returns/${returnId}/refund`, {
      method: "POST",
      body: JSON.stringify(body),
    }),
};
