"use client";

import { FormEvent, useEffect, useState } from "react";
import { api, Order, OrderDetail, ReturnDetail, ReturnRequest } from "../../lib/api";

export default function ReturnsPage() {
  const [returnsList, setReturnsList] = useState<ReturnRequest[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [selectedOrderDetail, setSelectedOrderDetail] = useState<OrderDetail | null>(null);
  const [selectedReturn, setSelectedReturn] = useState<ReturnDetail | null>(null);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // Submit return form
  const [orderId, setOrderId] = useState("");
  const [orderItemId, setOrderItemId] = useState("");
  const [quantity, setQuantity] = useState("1");
  const [reason, setReason] = useState("Customer changed mind");

  // Refund form
  const [refundAmount, setRefundAmount] = useState("0");
  const [refundMethod, setRefundMethod] = useState("CASH");

  const loadAll = async () => {
    try {
      const [rets, ords] = await Promise.all([api.getReturns(), api.getOrders()]);
      setReturnsList(rets);
      setOrders(ords.filter((o) => o.status !== "CANCELLED"));
    } catch (err: any) {
      setMessage({ type: "error", text: err.message });
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleOrderSelect = async (id: string) => {
    setOrderId(id);
    setOrderItemId("");
    setSelectedOrderDetail(null);
    if (!id) return;
    try {
      const detail = await api.getOrder(id);
      setSelectedOrderDetail(detail);
      if (detail.items[0]) setOrderItemId(detail.items[0].id);
    } catch (err: any) {
      setMessage({ type: "error", text: err.message });
    }
  };

  const handleSubmitReturn = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedOrderDetail) return;
    const item = selectedOrderDetail.items.find((i) => i.id === orderItemId);
    if (!item) return;

    setMessage(null);
    try {
      await api.createReturn({
        orderId,
        items: [
          {
            orderItemId: item.id,
            productId: item.productId,
            quantity: Number(quantity),
            reason,
          },
        ],
      });
      setMessage({ type: "success", text: "Return request submitted for inspection." });
      await loadAll();
    } catch (err: any) {
      setMessage({ type: "error", text: err.message });
    }
  };

  const openReturn = async (id: string) => {
    try {
      const detail = await api.getReturn(id);
      setSelectedReturn(detail);
    } catch (err: any) {
      setMessage({ type: "error", text: err.message });
    }
  };

  const handleInspect = async (
    returnItemId: string,
    disposition: "RESTOCKED" | "DAMAGED_WRITE_OFF"
  ) => {
    if (!selectedReturn) return;
    setMessage(null);
    try {
      await api.inspectReturnItem(selectedReturn.id, {
        returnItemId,
        disposition,
      });
      setMessage({ type: "success", text: `Item marked as ${disposition}.` });
      await loadAll();
      await openReturn(selectedReturn.id);
    } catch (err: any) {
      setMessage({ type: "error", text: err.message });
    }
  };

  const handleRefund = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedReturn) return;
    setMessage(null);
    try {
      await api.issueRefund(selectedReturn.id, {
        amount: Number(refundAmount),
        method: refundMethod,
      });
      setMessage({ type: "success", text: "Refund issued." });
      await loadAll();
      await openReturn(selectedReturn.id);
    } catch (err: any) {
      setMessage({ type: "error", text: err.message });
    }
  };

  return (
    <div className="container">
      <div className="page-header">
        <div>
          <h1 className="page-title">Returns &amp; Refunds</h1>
          <p className="page-subtitle">
            Submit customer returns, inspect items for restock or write-off, and issue refunds
          </p>
        </div>
      </div>

      {message && (
        <div className={`alert ${message.type === "error" ? "alert-error" : "alert-success"}`}>
          {message.text}
        </div>
      )}

      <div className="card">
        <h2 className="card-title">Submit Return Request</h2>
        <form onSubmit={handleSubmitReturn}>
          <div className="form-grid" style={{ marginBottom: "1rem" }}>
            <div className="field">
              <label>Order</label>
              <select
                className="select"
                value={orderId}
                onChange={(e) => handleOrderSelect(e.target.value)}
                required
              >
                <option value="">Select an order...</option>
                {orders.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.orderNumber} ({o.totalAmount} ETB)
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label>Order Item</label>
              <select
                className="select"
                value={orderItemId}
                onChange={(e) => setOrderItemId(e.target.value)}
                required
                disabled={!selectedOrderDetail}
              >
                {selectedOrderDetail?.items.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.productName} (Qty: {item.quantity})
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label>Return Quantity</label>
              <input
                type="number"
                min={1}
                className="input"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                required
              />
            </div>
            <div className="field">
              <label>Reason</label>
              <input
                className="input"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                required
              />
            </div>
          </div>
          <button type="submit" className="btn" disabled={!orderItemId}>
            Submit Return
          </button>
        </form>
      </div>

      <div className="card">
        <h2 className="card-title">Return Requests</h2>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Return #</th>
                <th>Order #</th>
                <th>Status</th>
                <th>Requested</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {returnsList.map((r) => (
                <tr key={r.id}>
                  <td>{r.returnNumber}</td>
                  <td>{r.orderNumber || r.orderId}</td>
                  <td>
                    <span className="badge badge-muted">{r.status}</span>
                  </td>
                  <td>{new Date(r.requestedAt).toLocaleString()}</td>
                  <td>
                    <button
                      className="btn btn-secondary btn-sm"
                      onClick={() => openReturn(r.id)}
                    >
                      Inspect / Refund
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {selectedReturn && (
        <div className="card">
          <div className="page-header" style={{ marginBottom: "0.75rem" }}>
            <h2 className="card-title" style={{ marginBottom: 0 }}>
              Return Detail: {selectedReturn.returnNumber}
            </h2>
            <button
              className="btn btn-secondary btn-sm"
              onClick={() => setSelectedReturn(null)}
            >
              Close
            </button>
          </div>
          <div className="table-wrap" style={{ marginBottom: "1rem" }}>
            <table>
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Qty</th>
                  <th>Reason</th>
                  <th>Disposition</th>
                  <th>Inspect</th>
                </tr>
              </thead>
              <tbody>
                {selectedReturn.items.map((item) => (
                  <tr key={item.id}>
                    <td>{item.productName || item.productId}</td>
                    <td>{item.quantity}</td>
                    <td>{item.reason}</td>
                    <td>
                      <span className="badge badge-muted">{item.disposition}</span>
                    </td>
                    <td>
                      {item.disposition === "PENDING_INSPECTION" ? (
                        <div className="row-actions">
                          <button
                            className="btn btn-sm"
                            onClick={() => handleInspect(item.id, "RESTOCKED")}
                          >
                            Restock
                          </button>
                          <button
                            className="btn btn-danger btn-sm"
                            onClick={() => handleInspect(item.id, "DAMAGED_WRITE_OFF")}
                          >
                            Damaged
                          </button>
                        </div>
                      ) : (
                        "—"
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <form onSubmit={handleRefund} className="form-grid">
            <div className="field">
              <label>Refund Amount (ETB)</label>
              <input
                type="number"
                min="0"
                step="0.01"
                className="input"
                value={refundAmount}
                onChange={(e) => setRefundAmount(e.target.value)}
                required
              />
            </div>
            <div className="field">
              <label>Method</label>
              <select
                className="select"
                value={refundMethod}
                onChange={(e) => setRefundMethod(e.target.value)}
              >
                <option value="CASH">CASH</option>
                <option value="BANK_TRANSFER">BANK_TRANSFER</option>
                <option value="MOBILE_MONEY">MOBILE_MONEY</option>
              </select>
            </div>
            <div className="field" style={{ justifyContent: "flex-end" }}>
              <button type="submit" className="btn">
                Issue Refund
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
