"use client";

import { FormEvent, useEffect, useState } from "react";
import { api, Customer, Order, OrderDetail, Product } from "../../lib/api";

interface CartLine {
  productId: string;
  quantity: number;
}

export default function OrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [selectedOrder, setSelectedOrder] = useState<OrderDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // New Order Form
  const [customerId, setCustomerId] = useState("");
  const [orderType, setOrderType] = useState<"IN_STORE" | "DELIVERY">("IN_STORE");
  const [paymentMethod, setPaymentMethod] = useState("CASH");
  const [discountAmount, setDiscountAmount] = useState("0");
  const [initialPayment, setInitialPayment] = useState("0");
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [cart, setCart] = useState<CartLine[]>([]);

  // Follow-up Payment Form
  const [payAmount, setPayAmount] = useState("");
  const [payMethod, setPayMethod] = useState("CASH");

  const loadData = async () => {
    setLoading(true);
    try {
      const [ords, prods, custs] = await Promise.all([
        api.getOrders(),
        api.getProducts(),
        api.getCustomers(),
      ]);
      setOrders(ords);
      setProducts(prods);
      setCustomers(custs);
      if (cart.length === 0 && prods[0]) {
        setCart([{ productId: prods[0].id, quantity: 1 }]);
      }
    } catch (err: any) {
      setMessage({ type: "error", text: err.message });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const estimatedTotal = cart.reduce((sum, line) => {
    const prod = products.find((p) => p.id === line.productId);
    if (!prod) return sum;
    const sub = Number(prod.retailPrice) * line.quantity;
    const tax = prod.isTaxable ? sub * Number(prod.taxRate) : 0;
    return sum + sub + tax;
  }, 0) - Number(discountAmount || 0);

  const handleCreateOrder = async (e: FormEvent) => {
    e.preventDefault();
    setMessage(null);
    try {
      const created = await api.createOrder({
        customerId: customerId || null,
        orderType,
        discountAmount: Number(discountAmount || 0),
        initialPaymentAmount: Number(initialPayment || 0),
        paymentMethod,
        deliveryAddress: orderType === "DELIVERY" ? deliveryAddress : undefined,
        items: cart.map((c) => ({ productId: c.productId, quantity: Number(c.quantity) })),
      });
      setMessage({
        type: "success",
        text: `Order ${created.orderNumber} created (${created.paymentStatus}).`,
      });
      setInitialPayment("0");
      setDiscountAmount("0");
      await loadData();
    } catch (err: any) {
      setMessage({ type: "error", text: err.message });
    }
  };

  const openOrder = async (id: string) => {
    try {
      const detail = await api.getOrder(id);
      setSelectedOrder(detail);
      setPayAmount(detail.outstandingBalance);
    } catch (err: any) {
      setMessage({ type: "error", text: err.message });
    }
  };

  const handleFulfilment = async (id: string, status: "DISPATCHED" | "DELIVERED") => {
    setMessage(null);
    try {
      await api.updateFulfilment(id, status);
      setMessage({ type: "success", text: `Order updated to ${status}.` });
      await loadData();
      if (selectedOrder?.id === id) await openOrder(id);
    } catch (err: any) {
      setMessage({ type: "error", text: err.message });
    }
  };

  const handleCancel = async (id: string) => {
    setMessage(null);
    try {
      await api.cancelOrder(id, "Cancelled from Web UI");
      setMessage({ type: "success", text: "Order cancelled and stock restored." });
      await loadData();
      if (selectedOrder?.id === id) await openOrder(id);
    } catch (err: any) {
      setMessage({ type: "error", text: err.message });
    }
  };

  const handleRecordPayment = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedOrder) return;
    setMessage(null);
    try {
      await api.recordPayment({
        orderId: selectedOrder.id,
        amount: Number(payAmount),
        method: payMethod,
      });
      setMessage({ type: "success", text: "Payment recorded." });
      await loadData();
      await openOrder(selectedOrder.id);
    } catch (err: any) {
      setMessage({ type: "error", text: err.message });
    }
  };

  return (
    <div className="container">
      <div className="page-header">
        <div>
          <h1 className="page-title">Orders &amp; POS Checkout</h1>
          <p className="page-subtitle">
            Create in-store or delivery orders, reserve/deduct stock, and record payments
          </p>
        </div>
      </div>

      {message && (
        <div className={`alert ${message.type === "error" ? "alert-error" : "alert-success"}`}>
          {message.text}
        </div>
      )}

      <div className="card">
        <h2 className="card-title">Create New Order</h2>
        <form onSubmit={handleCreateOrder}>
          <div className="form-grid" style={{ marginBottom: "1rem" }}>
            <div className="field">
              <label>Customer</label>
              <select
                className="select"
                value={customerId}
                onChange={(e) => setCustomerId(e.target.value)}
              >
                <option value="">Walk-in Customer</option>
                {customers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label>Order Type</label>
              <select
                className="select"
                value={orderType}
                onChange={(e) => setOrderType(e.target.value as "IN_STORE" | "DELIVERY")}
              >
                <option value="IN_STORE">IN_STORE (Immediate Handover)</option>
                <option value="DELIVERY">DELIVERY (Reserves Stock)</option>
              </select>
            </div>
            <div className="field">
              <label>Payment Method</label>
              <select
                className="select"
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
              >
                <option value="CASH">CASH</option>
                <option value="BANK_TRANSFER">BANK_TRANSFER</option>
                <option value="MOBILE_MONEY">MOBILE_MONEY</option>
                <option value="CREDIT_CARD">CREDIT_CARD</option>
              </select>
            </div>
            <div className="field">
              <label>Discount (ETB)</label>
              <input
                type="number"
                min={0}
                step="0.01"
                className="input"
                value={discountAmount}
                onChange={(e) => setDiscountAmount(e.target.value)}
              />
            </div>
            <div className="field">
              <label>Initial Payment (ETB)</label>
              <input
                type="number"
                min={0}
                step="0.01"
                className="input"
                value={initialPayment}
                onChange={(e) => setInitialPayment(e.target.value)}
              />
            </div>
            {orderType === "DELIVERY" && (
              <div className="field">
                <label>Delivery Address</label>
                <input
                  className="input"
                  placeholder="Bole, Addis Ababa"
                  value={deliveryAddress}
                  onChange={(e) => setDeliveryAddress(e.target.value)}
                />
              </div>
            )}
          </div>

          <div style={{ marginBottom: "1rem" }}>
            <label style={{ fontSize: "0.8rem", color: "var(--text-muted)", display: "block", marginBottom: "0.5rem" }}>
              Order Items
            </label>
            {cart.map((line, idx) => (
              <div
                key={idx}
                style={{ display: "flex", gap: "0.6rem", marginBottom: "0.5rem", flexWrap: "wrap" }}
              >
                <select
                  className="select"
                  style={{ flex: "1 1 280px" }}
                  value={line.productId}
                  onChange={(e) => {
                    const next = [...cart];
                    next[idx].productId = e.target.value;
                    setCart(next);
                  }}
                >
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.retailPrice} ETB · Avail: {p.availableStock})
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  min={1}
                  className="input"
                  style={{ width: 100 }}
                  value={line.quantity}
                  onChange={(e) => {
                    const next = [...cart];
                    next[idx].quantity = Number(e.target.value);
                    setCart(next);
                  }}
                />
                {cart.length > 1 && (
                  <button
                    type="button"
                    className="btn btn-danger btn-sm"
                    onClick={() => setCart(cart.filter((_, i) => i !== idx))}
                  >
                    Remove
                  </button>
                )}
              </div>
            ))}
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() =>
                products[0] && setCart([...cart, { productId: products[0].id, quantity: 1 }])
              }
            >
              + Add Item
            </button>
          </div>

          <div className="row-actions" style={{ alignItems: "center", justifyContent: "space-between" }}>
            <div style={{ fontWeight: 600 }}>
              Estimated Total: {Math.max(0, estimatedTotal).toFixed(2)} ETB
            </div>
            <button type="submit" className="btn">
              Confirm &amp; Place Order
            </button>
          </div>
        </form>
      </div>

      <div className="card">
        <h2 className="card-title">All Orders</h2>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Order #</th>
                <th>Customer</th>
                <th>Type</th>
                <th>Total</th>
                <th>Outstanding</th>
                <th>Payment</th>
                <th>Fulfilment</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={8} style={{ color: "var(--text-muted)" }}>
                    Loading orders...
                  </td>
                </tr>
              ) : (
                orders.map((o) => (
                  <tr key={o.id}>
                    <td>{o.orderNumber}</td>
                    <td>{o.customerName || "Walk-in"}</td>
                    <td>{o.orderType}</td>
                    <td>{o.totalAmount}</td>
                    <td>{o.outstandingBalance}</td>
                    <td>
                      <span
                        className={`badge ${
                          o.paymentStatus === "PAID"
                            ? "badge-success"
                            : o.paymentStatus === "PARTIALLY_PAID"
                            ? "badge-warning"
                            : "badge-danger"
                        }`}
                      >
                        {o.paymentStatus}
                      </span>
                    </td>
                    <td>
                      <span className="badge badge-muted">{o.fulfilmentStatus}</span>
                    </td>
                    <td>
                      <div className="row-actions">
                        <button
                          className="btn btn-secondary btn-sm"
                          onClick={() => openOrder(o.id)}
                        >
                          Details / Pay
                        </button>
                        {o.orderType === "DELIVERY" &&
                          o.status !== "CANCELLED" &&
                          o.fulfilmentStatus === "PREPARING" && (
                            <button
                              className="btn btn-sm"
                              onClick={() => handleFulfilment(o.id, "DISPATCHED")}
                            >
                              Dispatch
                            </button>
                          )}
                        {o.orderType === "DELIVERY" &&
                          o.status !== "CANCELLED" &&
                          o.fulfilmentStatus === "DISPATCHED" && (
                            <button
                              className="btn btn-sm"
                              onClick={() => handleFulfilment(o.id, "DELIVERED")}
                            >
                              Deliver
                            </button>
                          )}
                        {o.status !== "CANCELLED" &&
                          o.fulfilmentStatus !== "DISPATCHED" &&
                          o.fulfilmentStatus !== "DELIVERED" && (
                            <button
                              className="btn btn-danger btn-sm"
                              onClick={() => handleCancel(o.id)}
                            >
                              Cancel
                            </button>
                          )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {selectedOrder && (
        <div className="card">
          <div className="page-header" style={{ marginBottom: "0.75rem" }}>
            <h2 className="card-title" style={{ marginBottom: 0 }}>
              Order Detail: {selectedOrder.orderNumber}
            </h2>
            <button
              className="btn btn-secondary btn-sm"
              onClick={() => setSelectedOrder(null)}
            >
              Close
            </button>
          </div>
          <p className="page-subtitle" style={{ marginBottom: "1rem" }}>
            Total: {selectedOrder.totalAmount} ETB · Outstanding:{" "}
            {selectedOrder.outstandingBalance} ETB · Status: {selectedOrder.status}
          </p>

          <div className="grid-2">
            <div>
              <h3 style={{ fontSize: "0.95rem", marginBottom: "0.5rem" }}>Line Items</h3>
              <table>
                <thead>
                  <tr>
                    <th>Product</th>
                    <th>Qty</th>
                    <th>Price</th>
                    <th>Subtotal</th>
                  </tr>
                </thead>
                <tbody>
                  {selectedOrder.items.map((item) => (
                    <tr key={item.id}>
                      <td>{item.productName}</td>
                      <td>{item.quantity}</td>
                      <td>{item.unitPrice}</td>
                      <td>{item.lineSubtotal}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div>
              <h3 style={{ fontSize: "0.95rem", marginBottom: "0.5rem" }}>Record Payment</h3>
              {Number(selectedOrder.outstandingBalance) > 0 ? (
                <form onSubmit={handleRecordPayment} className="form-grid">
                  <div className="field">
                    <label>Amount (ETB)</label>
                    <input
                      type="number"
                      min="0.01"
                      step="0.01"
                      className="input"
                      value={payAmount}
                      onChange={(e) => setPayAmount(e.target.value)}
                      required
                    />
                  </div>
                  <div className="field">
                    <label>Method</label>
                    <select
                      className="select"
                      value={payMethod}
                      onChange={(e) => setPayMethod(e.target.value)}
                    >
                      <option value="CASH">CASH</option>
                      <option value="BANK_TRANSFER">BANK_TRANSFER</option>
                      <option value="MOBILE_MONEY">MOBILE_MONEY</option>
                    </select>
                  </div>
                  <div className="field" style={{ justifyContent: "flex-end" }}>
                    <button type="submit" className="btn">
                      Submit Payment
                    </button>
                  </div>
                </form>
              ) : (
                <p style={{ color: "var(--success)", fontSize: "0.9rem" }}>
                  This order is fully paid.
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
