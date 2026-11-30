"use client";

import { FormEvent, useEffect, useState } from "react";
import { api, Category, Product, StockMovement, StockReceipt, Supplier } from "../../lib/api";

export default function InventoryPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [receipts, setReceipts] = useState<StockReceipt[]>([]);
  const [movements, setMovements] = useState<StockMovement[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // New Product form
  const [sku, setSku] = useState("");
  const [name, setName] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [retailPrice, setRetailPrice] = useState("100");
  const [wholesalePrice, setWholesalePrice] = useState("85");
  const [costPrice, setCostPrice] = useState("60");
  const [minStock, setMinStock] = useState("5");

  // Receive Stock (WAC) form
  const [receiptNumber, setReceiptNumber] = useState(`REC-${Date.now().toString().slice(-6)}`);
  const [supplierId, setSupplierId] = useState("");
  const [receiptProductId, setReceiptProductId] = useState("");
  const [qtyReceived, setQtyReceived] = useState("10");
  const [damagedQty, setDamagedQty] = useState("0");
  const [unitCost, setUnitCost] = useState("50");

  // Stock Adjustment form
  const [adjustProductId, setAdjustProductId] = useState("");
  const [adjustDelta, setAdjustDelta] = useState("1");
  const [adjustReason, setAdjustReason] = useState("Cycle count correction");

  const loadAll = async (q = search) => {
    setLoading(true);
    try {
      const [prods, cats, sups, recs, movs] = await Promise.all([
        api.getProducts(q),
        api.getCategories(),
        api.getSuppliers(),
        api.getReceipts(),
        api.getMovements(),
      ]);
      setProducts(prods);
      setCategories(cats);
      setSuppliers(sups);
      setReceipts(recs.slice(0, 8));
      setMovements(movs.slice(0, 12));
      if (!supplierId && sups[0]) setSupplierId(sups[0].id);
      if (!receiptProductId && prods[0]) setReceiptProductId(prods[0].id);
      if (!adjustProductId && prods[0]) setAdjustProductId(prods[0].id);
    } catch (err: any) {
      setMessage({ type: "error", text: err.message });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleCreateProduct = async (e: FormEvent) => {
    e.preventDefault();
    setMessage(null);
    try {
      await api.createProduct({
        sku,
        name,
        categoryId: categoryId || null,
        retailPrice: Number(retailPrice),
        defaultWholesalePrice: Number(wholesalePrice),
        costPrice: Number(costPrice),
        minStockThreshold: Number(minStock),
        isTaxable: true,
        taxRate: 0.15,
      });
      setMessage({ type: "success", text: `Product "${name}" registered.` });
      setSku("");
      setName("");
      await loadAll();
    } catch (err: any) {
      setMessage({ type: "error", text: err.message });
    }
  };

  const handleReceiveStock = async (e: FormEvent) => {
    e.preventDefault();
    setMessage(null);
    try {
      await api.createReceipt({
        receiptNumber,
        supplierId,
        items: [
          {
            productId: receiptProductId,
            quantityReceived: Number(qtyReceived),
            damagedQuantityReceived: Number(damagedQty),
            unitCost: Number(unitCost),
          },
        ],
      });
      setMessage({
        type: "success",
        text: `Receipt ${receiptNumber} recorded and Weighted-Average Cost updated.`,
      });
      setReceiptNumber(`REC-${Date.now().toString().slice(-6)}`);
      await loadAll();
    } catch (err: any) {
      setMessage({ type: "error", text: err.message });
    }
  };

  const handleAdjustStock = async (e: FormEvent) => {
    e.preventDefault();
    setMessage(null);
    try {
      await api.adjustStock({
        productId: adjustProductId,
        quantityDelta: Number(adjustDelta),
        reason: adjustReason,
      });
      setMessage({ type: "success", text: "Stock adjustment recorded." });
      await loadAll();
    } catch (err: any) {
      setMessage({ type: "error", text: err.message });
    }
  };

  return (
    <div className="container">
      <div className="page-header">
        <div>
          <h1 className="page-title">Inventory &amp; Products</h1>
          <p className="page-subtitle">
            Track physical, reserved, and available stock plus Moving Weighted-Average Costing
          </p>
        </div>
        <div className="row-actions">
          <input
            className="input"
            style={{ width: 220 }}
            placeholder="Search SKU or name..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <button className="btn btn-secondary" onClick={() => loadAll(search)}>
            Search
          </button>
        </div>
      </div>

      {message && (
        <div className={`alert ${message.type === "error" ? "alert-error" : "alert-success"}`}>
          {message.text}
        </div>
      )}

      <div className="card">
        <h2 className="card-title">Product Catalogue &amp; Stock Balances</h2>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>SKU</th>
                <th>Name</th>
                <th>Category</th>
                <th>Cost (WAC)</th>
                <th>Retail</th>
                <th>Physical</th>
                <th>Reserved</th>
                <th>Available</th>
                <th>Alert</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={9} style={{ color: "var(--text-muted)" }}>
                    Loading products...
                  </td>
                </tr>
              ) : (
                products.map((p) => (
                  <tr key={p.id}>
                    <td>{p.sku}</td>
                    <td>{p.name}</td>
                    <td>{p.categoryName || "—"}</td>
                    <td>{p.costPrice}</td>
                    <td>{p.retailPrice}</td>
                    <td>{p.goodPhysicalStock}</td>
                    <td>{p.reservedStock}</td>
                    <td style={{ fontWeight: 700 }}>{p.availableStock}</td>
                    <td>
                      <span
                        className={`badge ${
                          p.inventoryAlert === "IN_STOCK"
                            ? "badge-success"
                            : p.inventoryAlert === "LOW_STOCK"
                            ? "badge-warning"
                            : "badge-danger"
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

      <div className="grid-2">
        <div className="card">
          <h2 className="card-title">Receive Stock (Inbound Receipt + WAC)</h2>
          <form onSubmit={handleReceiveStock}>
            <div className="form-grid" style={{ marginBottom: "1rem" }}>
              <div className="field">
                <label>Receipt Number</label>
                <input
                  className="input"
                  value={receiptNumber}
                  onChange={(e) => setReceiptNumber(e.target.value)}
                  required
                />
              </div>
              <div className="field">
                <label>Supplier</label>
                <select
                  className="select"
                  value={supplierId}
                  onChange={(e) => setSupplierId(e.target.value)}
                  required
                >
                  {suppliers.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label>Product</label>
                <select
                  className="select"
                  value={receiptProductId}
                  onChange={(e) => setReceiptProductId(e.target.value)}
                  required
                >
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.sku} — {p.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label>Quantity Received</label>
                <input
                  type="number"
                  min={1}
                  className="input"
                  value={qtyReceived}
                  onChange={(e) => setQtyReceived(e.target.value)}
                  required
                />
              </div>
              <div className="field">
                <label>Damaged Qty</label>
                <input
                  type="number"
                  min={0}
                  className="input"
                  value={damagedQty}
                  onChange={(e) => setDamagedQty(e.target.value)}
                />
              </div>
              <div className="field">
                <label>Unit Cost (ETB)</label>
                <input
                  type="number"
                  min={0}
                  step="0.01"
                  className="input"
                  value={unitCost}
                  onChange={(e) => setUnitCost(e.target.value)}
                  required
                />
              </div>
            </div>
            <button type="submit" className="btn">
              Record Stock Receipt
            </button>
          </form>
        </div>

        <div className="card">
          <h2 className="card-title">Register New Product</h2>
          <form onSubmit={handleCreateProduct}>
            <div className="form-grid" style={{ marginBottom: "1rem" }}>
              <div className="field">
                <label>SKU</label>
                <input
                  className="input"
                  placeholder="SKU-001"
                  value={sku}
                  onChange={(e) => setSku(e.target.value)}
                  required
                />
              </div>
              <div className="field">
                <label>Product Name</label>
                <input
                  className="input"
                  placeholder="Wireless Mouse"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>
              <div className="field">
                <label>Category</label>
                <select
                  className="select"
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                >
                  <option value="">None</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label>Retail Price</label>
                <input
                  type="number"
                  min={0}
                  step="0.01"
                  className="input"
                  value={retailPrice}
                  onChange={(e) => setRetailPrice(e.target.value)}
                  required
                />
              </div>
              <div className="field">
                <label>Wholesale Price</label>
                <input
                  type="number"
                  min={0}
                  step="0.01"
                  className="input"
                  value={wholesalePrice}
                  onChange={(e) => setWholesalePrice(e.target.value)}
                  required
                />
              </div>
              <div className="field">
                <label>Initial Cost Price</label>
                <input
                  type="number"
                  min={0}
                  step="0.01"
                  className="input"
                  value={costPrice}
                  onChange={(e) => setCostPrice(e.target.value)}
                />
              </div>
              <div className="field">
                <label>Min Stock Threshold</label>
                <input
                  type="number"
                  min={0}
                  className="input"
                  value={minStock}
                  onChange={(e) => setMinStock(e.target.value)}
                />
              </div>
            </div>
            <button type="submit" className="btn">
              Register Product
            </button>
          </form>
        </div>
      </div>

      <div className="grid-2">
        <div className="card">
          <h2 className="card-title">Manual Stock Adjustment</h2>
          <form onSubmit={handleAdjustStock}>
            <div className="form-grid" style={{ marginBottom: "1rem" }}>
              <div className="field">
                <label>Product</label>
                <select
                  className="select"
                  value={adjustProductId}
                  onChange={(e) => setAdjustProductId(e.target.value)}
                  required
                >
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.sku} — {p.name} (Avail: {p.availableStock})
                    </option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label>Quantity Delta (+ or -)</label>
                <input
                  type="number"
                  className="input"
                  value={adjustDelta}
                  onChange={(e) => setAdjustDelta(e.target.value)}
                  required
                />
              </div>
              <div className="field">
                <label>Reason</label>
                <input
                  className="input"
                  value={adjustReason}
                  onChange={(e) => setAdjustReason(e.target.value)}
                  required
                />
              </div>
            </div>
            <button type="submit" className="btn">
              Apply Adjustment
            </button>
          </form>
        </div>

        <div className="card">
          <h2 className="card-title">Recent Stock Receipts</h2>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Receipt #</th>
                  <th>Supplier</th>
                  <th>Total Cost</th>
                  <th>Date</th>
                </tr>
              </thead>
              <tbody>
                {receipts.map((r) => (
                  <tr key={r.id}>
                    <td>{r.receiptNumber}</td>
                    <td>{r.supplierName || r.supplierId}</td>
                    <td>{r.totalCost} ETB</td>
                    <td>{new Date(r.receiptDate).toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div className="card">
        <h2 className="card-title">Recent Stock Movements</h2>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Product</th>
                <th>Type</th>
                <th>Delta</th>
                <th>Before → After</th>
                <th>Reason</th>
                <th>Date</th>
              </tr>
            </thead>
            <tbody>
              {movements.map((m) => (
                <tr key={m.id}>
                  <td>{m.productName || m.productSku || m.productId}</td>
                  <td>
                    <span className="badge badge-muted">{m.type}</span>
                  </td>
                  <td style={{ fontWeight: 700 }}>
                    {m.quantityDelta > 0 ? `+${m.quantityDelta}` : m.quantityDelta}
                  </td>
                  <td>
                    {m.physicalStockBefore} → {m.physicalStockAfter}
                  </td>
                  <td style={{ color: "var(--text-muted)" }}>{m.reason || "—"}</td>
                  <td>{new Date(m.createdAt).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
