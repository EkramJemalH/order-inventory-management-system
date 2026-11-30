"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { api, DashboardMetrics, Order, Product } from "../lib/api";

export default function DashboardPage() {
  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [m, o, p] = await Promise.all([
        api.getDashboard(),
        api.getOrders(),
        api.getProducts(),
      ]);
      setMetrics(m);
      setOrders(o.slice(0, 6));
      setProducts(p.filter((item) => item.inventoryAlert !== "IN_STOCK"));
    } catch (err: any) {
      setError(err.message || "Failed to load dashboard data");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  return (
    <div className="container">
      <div className="page-header">
        <div>
          <h1 className="page-title">Overview</h1>
          <p className="page-subtitle">
            Important daily information, alerts, and action items
          </p>
        </div>
        <div className="row-actions">
          <button className="btn btn-secondary" onClick={loadData} disabled={loading}>
            {loading ? "Refreshing..." : "Refresh"}
          </button>
          <Link href="/inventory" className="btn btn-secondary">
            Receive Stock
          </Link>
          <Link href="/payments" className="btn btn-secondary">
            Collect Payment
          </Link>
          <Link href="/orders" className="btn">
            + New Order
          </Link>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {metrics && (
        <div className="grid-kpi">
          <div className="card" style={{ marginBottom: 0 }}>
            <div className="kpi-label">Sales Revenue</div>
            <div className="kpi-value">{metrics.salesRevenue} ETB</div>
            <p className="page-subtitle">VAT: {metrics.vatCollected} ETB</p>
          </div>
          <div className="card" style={{ marginBottom: 0 }}>
            <div className="kpi-label">Cash Collected</div>
            <div className="kpi-value" style={{ color: "var(--success)" }}>
              {metrics.cashCollected} ETB
            </div>
            <p className="page-subtitle">
              Outstanding: {metrics.outstandingCredit} ETB
            </p>
          </div>
          <div className="card" style={{ marginBottom: 0 }}>
            <div className="kpi-label">Gross Profit</div>
            <div className="kpi-value">{metrics.grossProfit} ETB</div>
            <p className="page-subtitle">
              Margin: {metrics.grossMarginPercent} (COGS: {metrics.costOfGoodsSold})
            </p>
          </div>
          <div className="card" style={{ marginBottom: 0 }}>
            <div className="kpi-label">Orders &amp; Alerts</div>
            <div className="kpi-value">{metrics.ordersCount} Orders</div>
            <p className="page-subtitle">
              {metrics.lowStockAlertsCount} low-stock alerts
            </p>
          </div>
        </div>
      )}

      <div className="grid-2">
        <div className="card">
          <div className="page-header" style={{ marginBottom: "0.75rem" }}>
            <h2 className="card-title" style={{ marginBottom: 0 }}>
              Recent Orders
            </h2>
            <Link href="/orders" className="btn btn-secondary btn-sm">
              View All
            </Link>
          </div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Order #</th>
                  <th>Type</th>
                  <th>Total</th>
                  <th>Payment</th>
                  <th>Fulfilment</th>
                </tr>
              </thead>
              <tbody>
                {orders.length === 0 ? (
                  <tr>
                    <td colSpan={5} style={{ color: "var(--text-muted)" }}>
                      No orders yet. Create one in Orders &amp; POS.
                    </td>
                  </tr>
                ) : (
                  orders.map((o) => (
                    <tr key={o.id}>
                      <td>{o.orderNumber}</td>
                      <td>{o.orderType}</td>
                      <td>{o.totalAmount}</td>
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
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="card">
          <div className="page-header" style={{ marginBottom: "0.75rem" }}>
            <h2 className="card-title" style={{ marginBottom: 0 }}>
              Stock Alerts
            </h2>
            <Link href="/inventory" className="btn btn-secondary btn-sm">
              Manage Stock
            </Link>
          </div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>SKU</th>
                  <th>Product</th>
                  <th>Available</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {products.length === 0 ? (
                  <tr>
                    <td colSpan={4} style={{ color: "var(--text-muted)" }}>
                      All active products are well stocked.
                    </td>
                  </tr>
                ) : (
                  products.map((p) => (
                    <tr key={p.id}>
                      <td>{p.sku}</td>
                      <td>{p.name}</td>
                      <td>{p.availableStock}</td>
                      <td>
                        <span
                          className={`badge ${
                            p.inventoryAlert === "OUT_OF_STOCK"
                              ? "badge-danger"
                              : "badge-warning"
                          }`}
                        >
                          {p.inventoryAlert}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
