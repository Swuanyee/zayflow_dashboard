export function MetricCard({ label, value, detail, trend }: { label: string; value: string; detail?: string; trend?: string }) {
  return (
    <section className="card metric-card">
      <p className="metric-label">{label}</p>
      <div>
        <p className="metric-value">{value}</p>
        {detail || trend ? <p className="metric-detail">{trend ? <span className={trend.startsWith("-") ? "trend-negative" : "trend-positive"}>{trend}</span> : null}{detail ? <span>{detail}</span> : null}</p> : null}
      </div>
    </section>
  );
}
