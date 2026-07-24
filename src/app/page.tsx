import Link from "next/link";
import { ArrowRight, TriangleAlert } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { RevenueBarChart, SalesByHourChart } from "@/components/Charts";
import { MetricCard } from "@/components/MetricCard";
import { categoryRevenue, organizationMetrics, salesByHour, stockoutRisks } from "@/lib/analytics";
import { formatCompactMoney, formatMoney, formatUnits, percentage } from "@/lib/format";
import { dashboardData } from "@/lib/mock-data";

export default function OverviewPage() {
  const metrics = organizationMetrics(dashboardData);
  const revenue = metrics.reduce((total, row) => total + row.revenue, 0);
  const profit = metrics.reduce((total, row) => total + row.grossProfit, 0);
  const stockValue = metrics.reduce((total, row) => total + row.stockValue, 0);
  const lowStock = metrics.reduce((total, row) => total + row.lowStockItems, 0);
  const risks = stockoutRisks(dashboardData);
  const visibleRisks = risks.slice(0, 5);

  return (
    <AppShell active="/">
      <div className="page-header">
        <div>
          <h1>Overview</h1>
          <p className="muted page-description">Sales, inventory, and sync status.</p>
        </div>
        <div className="toolbar">
          <button className="button primary">Create report</button>
          <button className="button ghost">Export CSV</button>
        </div>
      </div>

      <section className="grid metrics">
        <MetricCard label="Revenue" value={formatCompactMoney(revenue)} trend="+18.4%" detail="vs previous period" />
        <MetricCard label="Gross margin" value={percentage(revenue === 0 ? 0 : profit / revenue)} detail={formatMoney(profit)} />
        <MetricCard label="Inventory value" value={formatCompactMoney(stockValue)} trend="-3.1%" detail="at current cost" />
        <MetricCard label="Low-stock balances" value={String(lowStock)} detail="all locations" />
      </section>

      <section className="grid overview-split" style={{ marginTop: 14 }}>
        <div className="card overview-panel">
          <div className="section-title">
            <div>
              <h2>Revenue by category</h2>
              <p className="muted">Last 30 days.</p>
            </div>
            <span className="status neutral">All organizations</span>
          </div>
          <div className="chart-box overview-chart">
            <RevenueBarChart data={categoryRevenue(dashboardData)} />
          </div>
        </div>
        <div className="card overview-panel risk-panel">
          <div className="section-title risk-heading">
            <div>
              <h2>Stockout risk</h2>
              <p className="muted">Based on 30-day sales velocity.</p>
            </div>
            <span className="risk-summary"><TriangleAlert size={16} /> {risks.length} at risk</span>
          </div>
          <div className="risk-list">
            {visibleRisks.length === 0 ? <div className="empty-state"><strong>No projected stockouts</strong><p className="muted">All tracked balances have more than 14 days of cover.</p></div> : null}
            {visibleRisks.map((row, index) => {
              const days = Math.max(0, Math.ceil(row.daysRemaining ?? 0));
              const severity = days <= 3 ? "critical" : days <= 7 ? "warning" : "watch";
              return (
                <div key={`${row.organizationItem.id}-${row.locationName}`} className="risk-row">
                  <span className={`risk-rank ${severity}`}>{index + 1}</span>
                  <div className="risk-content">
                    <div className="risk-title-line">
                      <strong title={row.item.name}>{row.item.name}</strong>
                      <span className={`risk-days ${severity}`}>{days}d</span>
                    </div>
                    <p className="risk-meta">{row.organization.code} · {row.locationName} · {formatUnits(row.quantity)} {row.item.unitName}s left</p>
                    <div className="risk-track" aria-label={`${days} days of stock cover`}>
                      <span className={`risk-fill ${severity}`} style={{ width: `${Math.max(6, Math.min(100, (days / 14) * 100))}%` }} />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
          <Link href="/inventory" className="risk-link">View inventory details <ArrowRight size={15} /></Link>
        </div>
      </section>

      <section className="card" style={{ marginTop: 14 }}>
        <div className="section-title"><div><h2>Sales by hour</h2><p className="muted">Completed sales by local hour.</p></div><span className="status neutral">Asia/Yangon</span></div>
        <div className="chart-box" style={{ marginTop: 14 }}>
          <SalesByHourChart data={salesByHour(dashboardData)} />
        </div>
      </section>
    </AppShell>
  );
}
