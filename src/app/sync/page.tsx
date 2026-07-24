import { AppShell } from "@/components/AppShell";
import { MetricCard } from "@/components/MetricCard";
import { dashboardData } from "@/lib/mock-data";

export default function SyncPage() {
  const rejected = dashboardData.syncEvents.filter((event) => event.status === "rejected").length;
  const processed = dashboardData.syncEvents.filter((event) => event.status === "processed").length;

  return (
    <AppShell active="/sync">
      <div className="page-header">
        <div>
          <h1>Sync</h1>
          <p className="muted page-description">Devices, event sequences, and ingestion errors.</p>
        </div>
        <div className="toolbar"><button className="button primary">Provision device</button><button className="button ghost">Export logs</button></div>
      </div>
      <section className="grid metrics">
        <MetricCard label="Active devices" value={String(dashboardData.devices.filter((device) => device.status === "active").length)} />
        <MetricCard label="Processed events" value={String(processed)} />
        <MetricCard label="Rejected events" value={String(rejected)} detail="Needs review" />
        <MetricCard label="Oldest backlog" value="11m" detail="Fixture state" />
      </section>
      <section className="card" style={{ marginTop: 14 }}>
        <div className="section-title"><div><h2>Devices</h2><p className="muted">Status, last seen, and sequence.</p></div></div>
        <div className="table-wrap">
          <table>
            <thead><tr><th>Device</th><th>Organization</th><th>Location</th><th className="numeric">Last sequence</th><th>Last seen</th><th>Status</th></tr></thead>
            <tbody>
              {dashboardData.devices.map((device) => {
                const org = dashboardData.organizations.find((organization) => organization.id === device.organizationId);
                const location = dashboardData.locations.find((candidate) => candidate.id === device.locationId);
                return (
                  <tr key={device.id}>
                    <td><strong>{device.label}</strong><br /><span className="tiny">{device.id}</span></td>
                    <td>{org?.name}</td>
                    <td>{location?.name}</td>
                    <td className="numeric">{device.lastSequence}</td>
                    <td>{device.lastSeenAt ? new Date(device.lastSeenAt).toLocaleString() : "Never"}</td>
                    <td><span className={device.status === "active" ? "status" : "status neutral"}>{device.status}</span></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
      <section className="card" style={{ marginTop: 14 }}>
        <div className="section-title"><div><h2>Recent events</h2><p className="muted">Processed and rejected events.</p></div><span className="status neutral">Protocol v1</span></div>
        <div className="table-wrap">
          <table>
            <thead><tr><th>Event</th><th>Device</th><th>Type</th><th className="numeric">Sequence</th><th>Occurred</th><th>Status</th></tr></thead>
            <tbody>
              {dashboardData.syncEvents.slice(0, 18).map((event) => {
                const device = dashboardData.devices.find((candidate) => candidate.id === event.deviceId);
                return <tr key={event.eventId}><td><strong>{event.eventId.slice(0, 8)}</strong><br /><span className="tiny">{event.error ?? "processed cleanly"}</span></td><td>{device?.label}</td><td>{event.type}</td><td className="numeric">{event.sequence}</td><td>{new Date(event.occurredAt).toLocaleString()}</td><td><span className={event.status === "rejected" ? "status danger" : "status"}>{event.status}</span></td></tr>;
              })}
            </tbody>
          </table>
        </div>
      </section>
    </AppShell>
  );
}
