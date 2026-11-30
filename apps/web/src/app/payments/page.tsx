"use client";

import { FormEvent, useEffect, useState } from "react";
import { api, Order, PaymentRecord } from "../../lib/api";

export default function PaymentsPage() {
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [selectedOrderId, setSelectedOrderId] = useState("");
  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState("CASH");
  const [reference, setReference] = useState("");
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const [pays, ords] = await Promise.all([api.getPayments(), api.getOrders()]);
      setPayments(pays);
      const openCredit = ords.filter(
        (o) => o.status !== "CANCELLED" && Number(o.outstandingBalance) > 0
      );
      setOrders(openCredit);
      if (!selectedOrderId && openCredit[0]) {
        setSelectedOrderId(openCredit[0].id);
        setAmount(openCredit[0].outstandingBalance);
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

  const totalCollected = payments
    .filter((p) => p.status === "COMPLETED")
    .reduce((sum, p) => sum + Number(p.amount), 0);

  const totalOutstanding = orders.reduce(
    (sum, o) => sum + Number(o.outstandingBalance),
    0
  );

  const handleRecordPayment = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedOrderId) return;
    setMessage(null);
    try {
      await api.recordPayment({
        orderId: selectedOrderId,
        amount: Number(amount),
        method,
        transactionReference: reference || undefined,
        notes: notes || undefined,
      });
      setMessage({ type: "success", text: "Payment recorded and order balance updated." });
      setReference("");
      setNotes("");
      setSelectedOrderId("");
      setAmount("");
      await loadData();
    } catch (err: any) {
      setMessage({ type: "error", text: err.message });
    }
  };

  return (
    <div className="container">
      <div className="page-header">
        <div>
          <h1 className="page-title">Payments &amp; Credit</h1>
          <p className="page-subtitle">
            Payment records, outstanding balances, and installment collections
          </p>
        </div>
      </div>

      {message && (
        <div className={`alert ${message.type === "error" ? "alert-error" : "alert-success"}`}>
          {message.text}
        </div>
      )}

      <div className="grid-kpi">
        <div className="card" style={{ marginBottom: 0 }}>
          <div className="kpi-label">Total Cash Collected</div>
          <div className="kpi-value" style={{ color: "var(--success)" }}>
            {totalCollected.toFixed(2)} ETB
          </div>
          <p className="page-subtitle">{payments.length} completed transactions</p>
        </div>
        <div className="card" style={{ marginBottom: 0 }}>
          <div className="kpi-label">Outstanding Credit</div>
          <div className="kpi-value" style={{ color: "var(--warning)" }}>
            {totalOutstanding.toFixed(2)} ETB
          </div>
          <p className="page-subtitle">{orders.length} orders with open balance</p>
        </div>
      </div>

      <div className="grid-2">
        <div className="card">
          <h2 className="card-title">Record Installment / Payment</h2>
          {orders.length === 0 ? (
            <p className="page-subtitle">All active orders are fully paid.</p>
          ) : (
            <form onSubmit={handleRecordPayment}>
              <div className="form-grid" style={{ marginBottom: "1rem" }}>
                <div className="field">
                  <label>Order with Balance</label>
                  <select
                    className="select"
                    value={selectedOrderId}
                    onChange={(e) => {
                      setSelectedOrderId(e.target.value);
                      const found = orders.find((o) => o.id === e.target.value);
                      if (found) setAmount(found.outstandingBalance);
                    }}
                    required
                  >
                    <option value="">Select order...</option>
                    {orders.map((o) => (
                      <option key={o.id} value={o.id}>
                        {o.orderNumber} — {o.customerName || "Walk-in"} (Due: {o.outstandingBalance} ETB)
                      </option>
                    ))}
                  </select>
                </div>
                <div className="field">
                  <label>Amount (ETB)</label>
                  <input
                    type="number"
                    min="0.01"
                    step="0.01"
                    className="input"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    required
                  />
                </div>
                <div className="field">
                  <label>Method</label>
                  <select
                    className="select"
                    value={method}
                    onChange={(e) => setMethod(e.target.value)}
                  >
                    <option value="CASH">CASH</option>
                    <option value="BANK_TRANSFER">BANK_TRANSFER</option>
                    <option value="MOBILE_MONEY">MOBILE_MONEY</option>
                    <option value="CREDIT_CARD">CREDIT_CARD</option>
                    <option value="DEBIT_CARD">DEBIT_CARD</option>
                  </select>
                </div>
                <div className="field">
                  <label>Reference (Optional)</label>
                  <input
                    className="input"
                    placeholder="TXN-12345"
                    value={reference}
                    onChange={(e) => setReference(e.target.value)}
                  />
                </div>
                <div className="field">
                  <label>Notes (Optional)</label>
                  <input
                    className="input"
                    placeholder="Installment #2"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                  />
                </div>
              </div>
              <button type="submit" className="btn">
                Record Payment
              </button>
            </form>
          )}
        </div>

        <div className="card">
          <h2 className="card-title">Outstanding Credit Orders</h2>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Order #</th>
                  <th>Customer</th>
                  <th>Total</th>
                  <th>Outstanding</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {orders.length === 0 ? (
                  <tr>
                    <td colSpan={5} style={{ color: "var(--text-muted)" }}>
                      No outstanding balances.
                    </td>
                  </tr>
                ) : (
                  orders.map((o) => (
                    <tr key={o.id}>
                      <td>{o.orderNumber}</td>
                      <td>{o.customerName || "Walk-in"}</td>
                      <td>{o.totalAmount}</td>
                      <td style={{ fontWeight: 700, color: "var(--warning)" }}>
                        {o.outstandingBalance}
                      </td>
                      <td>
                        <span className="badge badge-warning">{o.paymentStatus}</span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div className="card">
        <h2 className="card-title">Payment History</h2>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Order #</th>
                <th>Amount</th>
                <th>Method</th>
                <th>Status</th>
                <th>Reference</th>
                <th>Paid At</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={6} style={{ color: "var(--text-muted)" }}>
                    Loading payments...
                  </td>
                </tr>
              ) : payments.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ color: "var(--text-muted)" }}>
                    No payments recorded yet.
                  </td>
                </tr>
              ) : (
                payments.map((p) => (
                  <tr key={p.id}>
                    <td>{p.orderNumber || p.orderId}</td>
                    <td style={{ fontWeight: 600 }}>{p.amount} ETB</td>
                    <td>{p.method}</td>
                    <td>
                      <span className="badge badge-success">{p.status}</span>
                    </td>
                    <td>{p.transactionReference || "—"}</td>
                    <td>{new Date(p.paidAt).toLocaleString()}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
