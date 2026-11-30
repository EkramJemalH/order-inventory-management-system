"use client";

import { useEffect, useState } from "react";
import { api, Order, PaymentRecord, ReturnRequest, StockMovement } from "../../lib/api";

interface ActivityItem {
  id: string;
  category: "INVENTORY" | "ORDER" | "PAYMENT" | "RETURN";
  title: string;
  details: string;
  timestamp: string;
}

export default function ActivityHistoryPage() {
  const [items, setItems] = useState<ActivityItem[]>([]);
  const [filter, setFilter] = useState<"ALL" | "INVENTORY" | "ORDER" | "PAYMENT" | "RETURN">("ALL");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadActivity = async () => {
    setLoading(true);
    setError(null);
    try {
      const [movements, orders, payments, returns] = await Promise.all([
        api.getMovements(),
        api.getOrders(),
        api.getPayments(),
        api.getReturns(),
      ]);

      const combined: ActivityItem[] = [
        ...movements.map((m: StockMovement) => ({
          id: `mov-${m.id}`,
          category: "INVENTORY" as const,
          title: `${m.type}: ${m.productName || m.productSku || m.productId}`,
          details: `Delta ${m.quantityDelta > 0 ? "+" : ""}${m.quantityDelta} (${m.physicalStockBefore} → ${m.physicalStockAfter}) · ${m.reason || "—"}`,
          timestamp: m.createdAt,
        })),
        ...orders.map((o: Order) => ({
          id: `ord-${o.id}`,
          category: "ORDER" as const,
          title: `Order ${o.orderNumber} (${o.orderType})`,
          details: `Total ${o.totalAmount} ETB · Payment: ${o.paymentStatus} · Fulfilment: ${o.fulfilmentStatus}`,
          timestamp: o.createdAt,
        })),
        ...payments.map((p: PaymentRecord) => ({
          id: `pay-${p.id}`,
          category: "PAYMENT" as const,
          title: `Payment for ${p.orderNumber || p.orderId}`,
          details: `${p.amount} ETB via ${p.method} (${p.status})`,
          timestamp: p.paidAt,
        })),
        ...returns.map((r: ReturnRequest) => ({
          id: `ret-${r.id}`,
          category: "RETURN" as const,
          title: `Return ${r.returnNumber} (${r.status})`,
          details: `Order: ${r.orderNumber || r.orderId} · ${r.notes || "Customer return"}`,
          timestamp: r.requestedAt,
        })),
      ];

      combined.sort(
        (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
      );
      setItems(combined);
    } catch (err: any) {
      setError(err.message || "Failed to load activity history");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadActivity();
  }, []);

  const visible =
    filter === "ALL" ? items : items.filter((i) => i.category === filter);

  return (
    <div className="container">
      <div className="page-header">
        <div>
          <h1 className="page-title">Activity History</h1>
          <p className="page-subtitle">
            Chronological log of inventory movements, orders, payments, and returns
          </p>
        </div>
        <div className="row-actions">
          {(["ALL", "INVENTORY", "ORDER", "PAYMENT", "RETURN"] as const).map((tab) => (
            <button
              key={tab}
              className={`btn btn-sm ${filter === tab ? "" : "btn-secondary"}`}
              onClick={() => setFilter(tab)}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <div className="card">
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Category</th>
                <th>Activity</th>
                <th>Details</th>
                <th>Timestamp</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={4} style={{ color: "var(--text-muted)" }}>
                    Loading activity...
                  </td>
                </tr>
              ) : visible.length === 0 ? (
                <tr>
                  <td colSpan={4} style={{ color: "var(--text-muted)" }}>
                    No activity found.
                  </td>
                </tr>
              ) : (
                visible.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <span
                        className={`badge ${
                          item.category === "INVENTORY"
                            ? "badge-warning"
                            : item.category === "PAYMENT"
                            ? "badge-success"
                            : item.category === "RETURN"
                            ? "badge-danger"
                            : "badge-muted"
                        }`}
                      >
                        {item.category}
                      </span>
                    </td>
                    <td style={{ fontWeight: 600 }}>{item.title}</td>
                    <td style={{ color: "var(--text-muted)" }}>{item.details}</td>
                    <td>{new Date(item.timestamp).toLocaleString()}</td>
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
