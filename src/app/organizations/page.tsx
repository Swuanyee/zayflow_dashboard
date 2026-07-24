import { AppShell } from "@/components/AppShell";
import { MetricCard } from "@/components/MetricCard";
import { organizationMetrics } from "@/lib/analytics";
import { formatMoney, percentage } from "@/lib/format";
import { dashboardData } from "@/lib/mock-data";

export default function OrganizationsPage() {
  const metrics = organizationMetrics(dashboardData);

  return (
    <AppShell active="/organizations">
      <div className="page-header">
        <div>
          <h1>Organizations</h1>
          <p className="muted page-description">Performance and inventory by organization.</p>
        </div>
      </div>
      <section className="grid metrics">
        <MetricCard label="Active organizations" value={String(dashboardData.organizations.length)} />
        <MetricCard label="Locations" value={String(dashboardData.locations.length)} />
        <MetricCard label="Registered devices" value={String(dashboardData.devices.length)} />
        <MetricCard label="Processed events" value={String(dashboardData.syncEvents.filter((event) => event.status === "processed").length)} />
      </section>
      <section className="card" style={{ marginTop: 14 }}>
        <div className="section-title"><div><h2>Performance</h2><p className="muted">Revenue, margin, GMROI, and stock value.</p></div></div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Organization</th>
                <th>City</th>
                <th className="numeric">Locations</th>
                <th className="numeric">Revenue</th>
                <th className="numeric">Margin</th>
                <th className="numeric">GMROI</th>
                <th className="numeric">Stock value</th>
              </tr>
            </thead>
            <tbody>
              {metrics.map((row) => (
                <tr key={row.organization.id}>
                  <td><strong>{row.organization.name}</strong><br /><span className="muted">{row.organization.code}</span></td>
                  <td>{row.organization.city}</td>
                  <td className="numeric">{dashboardData.locations.filter((location) => location.organizationId === row.organization.id).length}</td>
                  <td className="numeric">{formatMoney(row.revenue)}</td>
                  <td className="numeric">{percentage(row.margin)}</td>
                  <td className="numeric">{percentage(row.gmroi)}</td>
                  <td className="numeric">{formatMoney(row.stockValue)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </AppShell>
  );
}
