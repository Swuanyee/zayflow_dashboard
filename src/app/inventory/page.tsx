import { AppShell } from "@/components/AppShell";
import { MetricCard } from "@/components/MetricCard";
import { inventoryRows } from "@/lib/analytics";
import { formatMoney, formatUnits } from "@/lib/format";
import { dashboardData } from "@/lib/mock-data";

export default function InventoryPage() {
  const rows = inventoryRows(dashboardData);
  const stockValue = rows.reduce((total, row) => total + row.stockValue, 0);
  const lowStock = rows.filter((row) => row.lowStock).length;
  const deadStock = rows.filter((row) => row.daysRemaining === null).length;

  return (
    <AppShell active="/inventory">
      <div className="page-header">
        <div>
          <h1>Inventory</h1>
          <p className="muted page-description">Stock by organization and location.</p>
        </div>
        <div className="toolbar">
          <button className="button primary">Receive stock</button>
          <button className="button ghost">Export</button>
        </div>
      </div>
      <section className="filterbar" aria-label="Inventory filters">
        <input className="input" placeholder="Search item, SKU, or barcode" aria-label="Search inventory" />
        <select className="select" aria-label="Organization filter"><option>All organizations</option></select>
        <select className="select" aria-label="Category filter"><option>All categories</option></select>
        <span className="status warning">Low stock view</span>
      </section>
      <section className="grid metrics">
        <MetricCard label="Stock balances" value={String(rows.length)} />
        <MetricCard label="Inventory value" value={formatMoney(stockValue)} />
        <MetricCard label="Low stock" value={String(lowStock)} />
        <MetricCard label="No sales velocity" value={String(deadStock)} detail="review required" />
      </section>
      <section className="card" style={{ marginTop: 14 }}>
        <div className="section-title">
          <div><h2>Stock balances</h2><p className="muted">Current quantity, value, and days of cover.</p></div>
          <span className="status neutral">{rows.length} balances</span>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Item</th>
                <th>Organization</th>
                <th>Location</th>
                <th className="numeric">Qty</th>
                <th>Level</th>
                <th className="numeric">Cost</th>
                <th className="numeric">Price</th>
                <th className="numeric">Stock value</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={`${row.organizationItem.id}-${row.locationName}`}>
                  <td><strong>{row.item.name}</strong><br /><span className="muted">{row.organizationItem.localSku}</span></td>
                  <td>{row.organization.name}</td>
                  <td>{row.locationName}</td>
                  <td className="numeric">{formatUnits(row.quantity)}</td>
                  <td><div className="bar-track" aria-hidden="true"><div className="bar-fill" style={{ width: `${Math.min(100, Math.round((row.quantity / 90) * 100))}%` }} /></div><span className="tiny">{row.daysRemaining ? `${Math.ceil(row.daysRemaining)} days cover` : "No velocity"}</span></td>
                  <td className="numeric">{formatMoney(row.organizationItem.unitCost)}</td>
                  <td className="numeric">{formatMoney(row.organizationItem.sellingPrice)}</td>
                  <td className="numeric">{formatMoney(row.stockValue)}</td>
                  <td><span className={`status ${row.lowStock ? "warning" : ""}`}>{row.lowStock ? "Low stock" : "Healthy"}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </AppShell>
  );
}
