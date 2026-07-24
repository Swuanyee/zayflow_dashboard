import type * as React from "react";

export const chartColors = ["#0c8f62", "#2563eb", "#b76b00", "#9333ea", "#dc2626", "#0891b2", "#4d7c0f", "#be185d"];

function formatAxis(value: unknown) {
  const number = Number(value);
  if (Number.isNaN(number)) return String(value);
  if (Math.abs(number) >= 1_000_000) return `${(number / 1_000_000).toFixed(1)}m`;
  if (Math.abs(number) >= 1_000) return `${(number / 1_000).toFixed(0)}k`;
  return String(Math.round(number));
}

function finite(value: unknown) {
  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
}

function hasNumericData(data: Array<Record<string, unknown>>, keys: string[]) {
  return data.some((row) => keys.some((key) => finite(row[key]) !== 0));
}

function ChartFrame({ children, hasData, label }: { children: React.ReactNode; hasData: boolean; label: string }) {
  if (!hasData) {
    return <div className="chart-placeholder" aria-label={label}><strong>No chart data</strong><span>Try a wider period or different filters.</span></div>;
  }

  return <div className="native-chart" aria-label={label}>{children}</div>;
}

function linePoints(values: number[], width: number, height: number, padding: number, sharedMax: number) {
  const usableWidth = width - padding * 2;
  const usableHeight = height - padding * 2;
  return values.map((value, index) => {
    const x = padding + (values.length <= 1 ? usableWidth / 2 : (usableWidth * index) / (values.length - 1));
    const y = height - padding - (finite(value) / sharedMax) * usableHeight;
    return { x, y };
  });
}

function pathFromPoints(points: Array<{ x: number; y: number }>) {
  return points.map((point, index) => `${index === 0 ? "M" : "L"}${point.x.toFixed(2)} ${point.y.toFixed(2)}`).join(" ");
}

function LineChartSVG({ data, series }: { data: Array<Record<string, number | string>>; series: Array<{ key: string; label: string; color: string }> }) {
  const width = 860;
  const height = 300;
  const padding = 34;
  const allValues = series.flatMap((item) => data.map((row) => finite(row[item.key])));
  const max = Math.max(...allValues, 1);
  const yTicks = [0, max / 2, max];

  return (
    <svg className="native-chart-svg" viewBox={`0 0 ${width} ${height}`} role="img">
      <rect x="0" y="0" width={width} height={height} rx="16" fill="#fbfaf6" />
      {yTicks.map((tick) => {
        const y = height - padding - (tick / max) * (height - padding * 2);
        return <g key={tick}><line x1={padding} x2={width - padding} y1={y} y2={y} stroke="#e6dfd2" strokeDasharray="4 4" /><text x="8" y={y + 4} className="native-chart-tick">{formatAxis(tick)}</text></g>;
      })}
      {series.map((item) => {
        const points = linePoints(data.map((row) => finite(row[item.key])), width, height, padding, max);
        return <path key={item.key} d={pathFromPoints(points)} fill="none" stroke={item.color} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />;
      })}
      {data.filter((_, index) => index === 0 || index === data.length - 1 || index % Math.ceil(data.length / 5) === 0).map((row, index) => {
        const sourceIndex = data.indexOf(row);
        const x = padding + ((width - padding * 2) * sourceIndex) / Math.max(1, data.length - 1);
        return <text key={`${row.date}-${index}`} x={x} y={height - 9} textAnchor="middle" className="native-chart-tick">{row.date}</text>;
      })}
    </svg>
  );
}

function Legend({ series }: { series: Array<{ key: string; label: string; color: string }> }) {
  return (
    <div className="native-chart-legend">
      {series.map((item) => <span key={item.key}><span className="legend-dot" style={{ background: item.color }} />{item.label}</span>)}
    </div>
  );
}

export function RevenueBarChart({ data }: { data: Array<{ name: string; revenue: number }> }) {
  const chartData = data.map((row) => ({ ...row, revenue: finite(row.revenue) }));
  const max = Math.max(...chartData.map((row) => row.revenue), 1);
  return (
    <ChartFrame hasData={hasNumericData(chartData, ["revenue"])} label="revenue by category chart">
      <div className="native-bar-list">
        {chartData.map((row) => (
          <div key={row.name} className="native-bar-row">
            <span className="native-bar-label" title={row.name}>{row.name}</span>
            <span className="native-bar-track"><span className="native-bar-fill" style={{ width: `${Math.max(3, (row.revenue / max) * 100)}%` }} /></span>
            <strong>{formatAxis(row.revenue)} Ks</strong>
          </div>
        ))}
      </div>
    </ChartFrame>
  );
}

export function ComparisonChart({ data }: { data: Array<{ name: string; revenue: number; profit: number; stockValue: number }> }) {
  const chartData = data.map((row) => ({ ...row, revenue: finite(row.revenue), profit: finite(row.profit), stockValue: finite(row.stockValue) }));
  const max = Math.max(...chartData.flatMap((row) => [row.revenue, row.profit, row.stockValue]), 1);
  const keys = [
    { key: "revenue", label: "Revenue", color: chartColors[0] },
    { key: "profit", label: "Profit", color: chartColors[1] },
    { key: "stockValue", label: "Stock", color: chartColors[2] }
  ];

  return (
    <ChartFrame hasData={hasNumericData(chartData, ["revenue", "profit", "stockValue"])} label="organization comparison chart">
      <div className="native-grouped-bars">
        {chartData.map((row) => (
          <div key={row.name} className="native-group">
            <div className="native-group-bars">
              {keys.map((item) => <span key={item.key} style={{ height: `${Math.max(4, (finite(row[item.key as keyof typeof row]) / max) * 100)}%`, background: item.color }} title={`${item.label}: ${formatAxis(row[item.key as keyof typeof row])} Ks`} />)}
            </div>
            <span>{row.name}</span>
          </div>
        ))}
      </div>
      <Legend series={keys} />
    </ChartFrame>
  );
}

export function SalesByHourChart({ data }: { data: Array<{ hour: string; revenue: number }> }) {
  const chartData = data.map((row) => ({ date: row.hour, revenue: finite(row.revenue) }));
  return (
    <ChartFrame hasData={hasNumericData(chartData, ["revenue"])} label="sales by hour chart">
      <LineChartSVG data={chartData} series={[{ key: "revenue", label: "Revenue", color: chartColors[0] }]} />
    </ChartFrame>
  );
}

export function TrendLineChart({ data, metric }: { data: Array<{ date: string; value: number }>; metric: string }) {
  const chartData = data.map((row) => ({ date: row.date, value: finite(row.value) }));
  return (
    <ChartFrame hasData={hasNumericData(chartData, ["value"])} label={`${metric} trend chart`}>
      <LineChartSVG data={chartData} series={[{ key: "value", label: metric, color: chartColors[0] }]} />
    </ChartFrame>
  );
}

export function MultiSeriesTrendChart({
  data,
  series
}: {
  data: Array<Record<string, number | string>>;
  series: Array<{ key: string; label: string; color: string }>;
  metric: string;
  scale: "absolute" | "indexed";
}) {
  const keys = series.map((item) => item.key);
  const chartData = data.map((row) => Object.fromEntries(Object.entries(row).map(([key, value]) => [key, key === "date" ? value : finite(value)])) as Record<string, number | string>);
  return (
    <ChartFrame hasData={series.length > 0 && hasNumericData(chartData, keys)} label="multi-series trend chart">
      <LineChartSVG data={chartData} series={series} />
      <Legend series={series} />
    </ChartFrame>
  );
}

export function RankingBarChart({ data }: { data: Array<{ name: string; value: number }> }) {
  const chartData = data.map((row) => ({ ...row, value: finite(row.value) }));
  const max = Math.max(...chartData.map((row) => row.value), 1);
  return (
    <ChartFrame hasData={hasNumericData(chartData, ["value"])} label="ranking chart">
      <div className="native-bar-list compact">
        {chartData.map((row) => (
          <div key={row.name} className="native-bar-row">
            <span className="native-bar-label" title={row.name}>{row.name}</span>
            <span className="native-bar-track"><span className="native-bar-fill" style={{ width: `${Math.max(3, (row.value / max) * 100)}%` }} /></span>
            <strong>{formatAxis(row.value)}</strong>
          </div>
        ))}
      </div>
    </ChartFrame>
  );
}
