"use client";

import { useEffect, useState } from "react";
import { api, API_BASE, DashboardMetrics, Product } from "../../lib/api";

export default function ReportsPage() {
  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([api.getDashboard(), api.getProducts()])
      .then(([m, p]) => {
        setMetrics(m);
        setProducts(p);
      })
      .catch((err: any) => setError(err.message || "Failed to load reports"));
  }, []);

  const totalInventoryValue = products.reduce(
    (sum, p) => sum + p.goodPhysicalStock * Number(p.costPrice),
    0
  );

  return (
    <div className="container">
      <div className="page-header">
        <div>
          <h1 className="page-title">Reports &amp; Performance</h1>
          <p className="page-subtitle">
            Revenue, VAT, Cost of Goods Sold (WAC), Gross Profit, Margins, and CSV exports
          </p>
        </div>
        <div className="row-actions">
          <a
            href={`${API_BASE}/reports/inventory/export`}
            target="_blank"
            rel="noreferrer"
            className="btn btn-secondary"
          >
            Export Inventory CSV
          </a>
          <a
            href={`${API_BASE}/reports/sales/export`}
            target="_blank"
            rel="noreferrer"
            className="btn"
          >
            Export Sales CSV
          </a>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {metrics && (
        <>
          <div className="grid-kpi">
            <div className="card" style={{ marginBottom: 0 }}>
              <div className="kpi-label">Sales Revenue (Excl. VAT)</div>
              <div className="kpi-value">{metrics.salesRevenue} ETB</div>
            </div>
            <div className="card" style={{ marginBottom: 0 }}>
              <div className="kpi-label">VAT Collected</div>
              <div className="kpi-value">{metrics.vatCollected} ETB</div>
            </div>
            <div className="card" style={{ marginBottom: 0 }}>
              <div className="kpi-label">Cost of Goods Sold</div>
              <div className="kpi-value">{metrics.costOfGoodsSold} ETB</div>
            </div>
            <div className="card" style={{ marginBottom: 0 }}>
              <div className="kpi-label">Gross Profit &amp; Margin</div>
              <div className="kpi-value" style={{ color: "var(--success)" }}>
                {metrics.grossProfit} ETB
              </div>
              <p className="page-subtitle">Margin: {metrics.grossMarginPercent}</p>
            </div>
          </div>

          <div className="grid-2">
            <div className="card">
              <h2 className="card-title">Cash &amp; Credit Summary</h2>
              <table>
                <tbody>
                  <tr>
                    <td>Total Cash Collected</td>
                    <td style={{ fontWeight: 700, color: "var(--success)" }}>
                      {metrics.cashCollected} ETB
                    </td>
                  </tr>
                  <tr>
                    <td>Outstanding Customer Credit</td>
                    <td style={{ fontWeight: 700, color: "var(--warning)" }}>
                      {metrics.outstandingCredit} ETB
                    </td>
                  </tr>
                  <tr>
                    <td>Total Valid Orders</td>
                    <td style={{ fontWeight: 700 }}>{metrics.ordersCount}</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div className="card">
              <h2 className="card-title">Inventory Valuation (WAC)</h2>
              <table>
                <tbody>
                  <tr>
                    <td>Total Stock Value (at WAC Cost)</td>
                    <td style={{ fontWeight: 700 }}>{totalInventoryValue.toFixed(2)} ETB</td>
                  </tr>
                  <tr>
                    <td>Active Products</td>
                    <td style={{ fontWeight: 700 }}>{products.length}</td>
                  </tr>
                  <tr>
                    <td>Low / Out-of-Stock Alerts</td>
                    <td style={{ fontWeight: 700, color: "var(--warning)" }}>
                      {metrics.lowStockAlertsCount}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
