"use client";

import * as React from "react";
import { X } from "lucide-react";
import { MultiSeriesTrendChart, RankingBarChart, chartColors } from "@/components/Charts";
import { MultiSelectFilter } from "@/components/MultiSelectFilter";
import { formatMoney, formatQuantity, percentage } from "@/lib/format";
import { dashboardData } from "@/lib/mock-data";

type Metric = "revenue" | "profit" | "margin" | "stockValue";
type Period = "7" | "14" | "30";
type CompareBy = "organizations" | "categories";
type Scale = "absolute" | "indexed";

const metricLabels: Record<Metric, string> = {
  revenue: "Revenue",
  profit: "Gross profit",
  margin: "Gross margin",
  stockValue: "Inventory value"
};

function isoDateKey(date: string) {
  return date.slice(0, 10);
}

function latestFixtureDate() {
  const dates = [
    ...dashboardData.sales.map((sale) => isoDateKey(sale.occurredAt)),
    ...dashboardData.inventoryDailySnapshots.map((snapshot) => snapshot.snapshotDate)
  ].sort();
  return dates.at(-1) ?? new Date().toISOString().slice(0, 10);
}

function datesForPeriod(period: Period, latestDate: string) {
  const max = new Date(`${latestDate}T00:00:00.000Z`).getTime();
  return Array.from({ length: Number(period) }, (_, index) => {
    const date = new Date(max - (Number(period) - 1 - index) * 86_400_000).toISOString().slice(0, 10);
    return { iso: date, label: date.slice(5, 10) };
  });
}

function saleInPeriod(occurredAt: string, dateSet: Set<string>) {
  return dateSet.has(isoDateKey(occurredAt));
}

function indexed(values: number[]) {
  const baseline = values.find((value) => value > 0) ?? values[0] ?? 0;
  if (baseline === 0) return values.map(() => 0);
  return values.map((value) => Math.round((value / baseline) * 1000) / 10);
}

function metricValue(metric: Metric, revenue: number, cost: number, stockValue: number) {
  if (metric === "profit") return revenue - cost;
  if (metric === "margin") return revenue === 0 ? 0 : ((revenue - cost) / revenue) * 100;
  if (metric === "stockValue") return stockValue;
  return revenue;
}

function firstAndLastComparable(values: number[]) {
  const firstIndex = values.findIndex((value) => value !== 0);
  if (firstIndex === -1) return { first: 0, latest: 0 };
  const latest = [...values].reverse().find((value) => value !== 0) ?? values[firstIndex];
  return { first: values[firstIndex], latest };
}

export function AnalyticsExplorer() {
  const [compareBy, setCompareBy] = React.useState<CompareBy>("organizations");
  const [selectedOrganizationIds, setSelectedOrganizationIds] = React.useState<string[]>([]);
  const [categoryId, setCategoryId] = React.useState("all");
  const [selectedCategoryIds, setSelectedCategoryIds] = React.useState<string[]>(() => dashboardData.categories.slice(0, 2).map((category) => category.id));
  const [metric, setMetric] = React.useState<Metric>("revenue");
  const [period, setPeriod] = React.useState<Period>("30");
  const [scale, setScale] = React.useState<Scale>("absolute");

  const dateRange = datesForPeriod(period, latestFixtureDate());
  const dateSet = new Set(dateRange.map((date) => date.iso));
  const selectedOrganizationIdSet = new Set(selectedOrganizationIds);
  const selectedCategoryIdSet = new Set(selectedCategoryIds);
  const categoryItemIds = new Set(dashboardData.masterItems.filter((item) => {
    if (compareBy === "organizations") return categoryId === "all" || item.categoryId === categoryId;
    return selectedCategoryIdSet.has(item.categoryId);
  }).map((item) => item.id));
  const scopedOrganizationItems = dashboardData.organizationItems.filter((item) => {
    const matchesOrganization = selectedOrganizationIds.length === 0 || selectedOrganizationIdSet.has(item.organizationId);
    const matchesCategory = categoryItemIds.has(item.masterItemId);
    return matchesOrganization && matchesCategory;
  });
  const scopedOrganizationItemIds = new Set(scopedOrganizationItems.map((item) => item.id));
  const scopedSales = dashboardData.sales.filter((sale) => saleInPeriod(sale.occurredAt, dateSet) && (selectedOrganizationIds.length === 0 || selectedOrganizationIdSet.has(sale.organizationId)));
  const scopedSaleIds = new Set(scopedSales.map((sale) => sale.id));
  const scopedLines = dashboardData.saleLines.filter((line) => scopedSaleIds.has(line.saleId) && scopedOrganizationItemIds.has(line.organizationItemId));
  const filteredTransactionCount = new Set(scopedLines.map((line) => line.saleId)).size;
  const revenue = scopedLines.reduce((total, line) => total + line.lineTotal.minorUnits, 0);
  const cost = scopedLines.reduce((total, line) => total + line.costTotal.minorUnits, 0);
  const units = scopedLines.reduce((total, line) => total + line.quantity.microUnits, 0);
  const stockValue = dashboardData.inventoryDailySnapshots
    .filter((snapshot) => dateRange.at(-1)?.iso === snapshot.snapshotDate && scopedOrganizationItemIds.has(snapshot.organizationItemId))
    .reduce((total, snapshot) => total + snapshot.inventoryValue.minorUnits, 0);
  const profit = revenue - cost;
  const margin = revenue === 0 ? 0 : profit / revenue;

  const compareTargets = compareBy === "organizations"
    ? selectedOrganizationIds.length === 0
      ? [{ key: "aggregate", label: "Aggregate", color: chartColors[0] }]
      : dashboardData.organizations.filter((organization) => selectedOrganizationIdSet.has(organization.id)).map((organization, index) => ({ key: organization.id, label: organization.code, color: chartColors[index % chartColors.length] }))
    : dashboardData.categories.filter((category) => selectedCategoryIds.includes(category.id)).map((category, index) => ({ key: category.id, label: category.name, color: chartColors[index % chartColors.length] }));

  const seriesValues = compareTargets.map((target) => {
    const targetOrganizationItemIds = new Set(dashboardData.organizationItems.filter((item) => {
      const masterItem = dashboardData.masterItems.find((candidate) => candidate.id === item.masterItemId);
      if (!masterItem) return false;
      if (compareBy === "organizations") {
        return (target.key === "aggregate" || item.organizationId === target.key) && (categoryId === "all" || masterItem.categoryId === categoryId);
      }
      return masterItem.categoryId === target.key && (selectedOrganizationIds.length === 0 || selectedOrganizationIdSet.has(item.organizationId));
    }).map((item) => item.id));
    const dailyPoints = dateRange.map((date) => {
      const saleIdsForDay = new Set(dashboardData.sales
        .filter((sale) => isoDateKey(sale.occurredAt) === date.iso && (compareBy === "categories" ? selectedOrganizationIds.length === 0 || selectedOrganizationIdSet.has(sale.organizationId) : true))
        .map((sale) => sale.id));
      const lines = dashboardData.saleLines.filter((line) => saleIdsForDay.has(line.saleId) && targetOrganizationItemIds.has(line.organizationItemId));
      const dayRevenue = lines.reduce((total, line) => total + line.lineTotal.minorUnits, 0);
      const dayCost = lines.reduce((total, line) => total + line.costTotal.minorUnits, 0);
      const dayStock = dashboardData.inventoryDailySnapshots
        .filter((snapshot) => snapshot.snapshotDate === date.iso && targetOrganizationItemIds.has(snapshot.organizationItemId))
        .reduce((total, snapshot) => total + snapshot.inventoryValue.minorUnits, 0);
      return { revenue: dayRevenue, cost: dayCost, stockValue: dayStock };
    });
    const values = dailyPoints.map((point) => {
      const value = metricValue(metric, point.revenue, point.cost, point.stockValue);
      return metric === "margin" ? Math.round(value * 10) / 10 : Math.round(value / 100);
    });
    const scaled = scale === "indexed" && metric !== "margin" ? indexed(values) : values;
    const periodRevenue = dailyPoints.reduce((total, point) => total + point.revenue, 0);
    const periodCost = dailyPoints.reduce((total, point) => total + point.cost, 0);
    const latestStock = dailyPoints.at(-1)?.stockValue ?? 0;
    const absolutePeriodValue = metricValue(metric, periodRevenue, periodCost, latestStock);
    const rankingValue = scale === "indexed" && metric !== "margin"
      ? (scaled.at(-1) ?? 0)
      : metric === "margin"
        ? Math.round(absolutePeriodValue * 10) / 10
        : Math.round(absolutePeriodValue / 100);
    return { ...target, values: scaled, rankingValue };
  });

  const comparisonData = dateRange.map((date, index) => {
    const row: Record<string, number | string> = { date: date.label };
    for (const series of seriesValues) row[series.key] = series.values[index] ?? 0;
    return row;
  });
  const comparisonSeries = seriesValues.map((series) => ({ key: series.key, label: series.label, color: series.color }));
  const canRenderComparison = compareBy === "organizations" || selectedCategoryIds.length >= 2;
  const organizationOptions = dashboardData.organizations.map((organization) => ({ id: organization.id, label: organization.name, shortLabel: organization.code }));
  const categoryOptions = dashboardData.categories.map((category) => ({ id: category.id, label: category.name }));

  const ranking = seriesValues.map((series) => ({ name: series.label, value: series.rankingValue })).sort((a, b) => b.value - a.value);

  const itemRows = Array.from(scopedOrganizationItemIds).flatMap((organizationItemId) => {
    const organizationItem = dashboardData.organizationItems.find((item) => item.id === organizationItemId);
    if (!organizationItem) return [];
    const masterItem = dashboardData.masterItems.find((item) => item.id === organizationItem.masterItemId);
    const organization = dashboardData.organizations.find((item) => item.id === organizationItem.organizationId);
    const lines = scopedLines.filter((line) => line.organizationItemId === organizationItemId);
    const itemRevenue = lines.reduce((total, line) => total + line.lineTotal.minorUnits, 0);
    const itemCost = lines.reduce((total, line) => total + line.costTotal.minorUnits, 0);
    const itemUnits = lines.reduce((total, line) => total + line.quantity.microUnits, 0);
    const marginValue = itemRevenue === 0 ? 0 : (itemRevenue - itemCost) / itemRevenue;
    return itemRevenue > 0 ? [{ organizationItem, masterItem, organization, itemRevenue, itemCost, itemUnits, marginValue }] : [];
  }).sort((a, b) => b.itemRevenue - a.itemRevenue).slice(0, 12);

  return (
    <div className="grid" style={{ gap: 14 }}>
      <section className="panel analytics-filters" aria-label="Analytics filters">
        <div className="analytics-filter-grid">
          <div className="filter-control">
            <span className="filter-label">Compare</span>
            <div className="segmented" aria-label="Compare by">
              <button className={compareBy === "organizations" ? "active" : ""} onClick={() => setCompareBy("organizations")}>Organizations</button>
              <button className={compareBy === "categories" ? "active" : ""} onClick={() => {
                setCompareBy("categories");
                setSelectedCategoryIds((current) => current.length >= 2 ? current : dashboardData.categories.slice(0, 2).map((category) => category.id));
              }}>Categories</button>
            </div>
          </div>
          <MultiSelectFilter label="Organizations" options={organizationOptions} selectedIds={selectedOrganizationIds} onChange={setSelectedOrganizationIds} emptyLabel="Aggregate" />
          {compareBy === "organizations" ? (
            <div className="filter-control">
              <label className="filter-label" htmlFor="analytics-category">Category</label>
              <select id="analytics-category" className="select filter-select" value={categoryId} onChange={(event) => setCategoryId(event.target.value)}>
                <option value="all">All categories</option>
                {dashboardData.categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
              </select>
            </div>
          ) : (
            <MultiSelectFilter label="Categories" options={categoryOptions} selectedIds={selectedCategoryIds} onChange={setSelectedCategoryIds} emptyLabel="Choose categories" />
          )}
          <div className="filter-control">
            <span className="filter-label">Period</span>
            <div className="segmented" aria-label="Reporting period">
              {(["7", "14", "30"] as Period[]).map((option) => <button key={option} className={period === option ? "active" : ""} onClick={() => setPeriod(option)}>{option}d</button>)}
            </div>
          </div>
          <div className="filter-control metric-filter">
            <span className="filter-label">Metric</span>
            <div className="segmented" aria-label="Metric">
              {(Object.keys(metricLabels) as Metric[]).map((option) => <button key={option} className={metric === option ? "active" : ""} onClick={() => setMetric(option)}>{metricLabels[option]}</button>)}
            </div>
          </div>
          <div className="filter-control">
            <span className="filter-label">Scale</span>
            <div className="segmented" aria-label="Scale">
              <button className={scale === "absolute" ? "active" : ""} onClick={() => setScale("absolute")}>Absolute</button>
              <button className={scale === "indexed" ? "active" : ""} disabled={metric === "margin"} onClick={() => setScale("indexed")}>Indexed</button>
            </div>
          </div>
        </div>
        <div className="active-filter-row">
          <span className="filter-label">Scope</span>
          {selectedOrganizationIds.length === 0 ? <span className="filter-token static">All organizations · aggregate</span> : selectedOrganizationIds.map((id) => {
            const organization = dashboardData.organizations.find((candidate) => candidate.id === id);
            return <button className="filter-token" key={id} onClick={() => setSelectedOrganizationIds(selectedOrganizationIds.filter((selectedId) => selectedId !== id))}>{organization?.code}<X size={12} /></button>;
          })}
          {compareBy === "organizations" && categoryId !== "all" ? <button className="filter-token category" onClick={() => setCategoryId("all")}>{dashboardData.categories.find((category) => category.id === categoryId)?.name}<X size={12} /></button> : null}
          {compareBy === "categories" ? selectedCategoryIds.map((id) => {
            const category = dashboardData.categories.find((candidate) => candidate.id === id);
            return <button className="filter-token category" key={id} onClick={() => setSelectedCategoryIds(selectedCategoryIds.filter((selectedId) => selectedId !== id))}>{category?.name}<X size={12} /></button>;
          }) : null}
          {(selectedOrganizationIds.length > 0 || (compareBy === "organizations" && categoryId !== "all") || (compareBy === "categories" && selectedCategoryIds.length > 0)) ? <button className="clear-filters" onClick={() => { setSelectedOrganizationIds([]); setCategoryId("all"); setSelectedCategoryIds(compareBy === "categories" ? dashboardData.categories.slice(0, 2).map((category) => category.id) : []); }}>Reset scope</button> : null}
        </div>
      </section>

      <section className="grid metrics">
        <div className="card metric-card"><p className="metric-label">Revenue</p><div><p className="metric-value">{formatMoney(revenue)}</p><p className="metric-detail"><span>{filteredTransactionCount} matching transactions</span></p></div></div>
        <div className="card metric-card"><p className="metric-label">Gross profit</p><div><p className="metric-value">{formatMoney(profit)}</p><p className="metric-detail"><span>{percentage(margin)} margin</span></p></div></div>
        <div className="card metric-card"><p className="metric-label">Units sold</p><div><p className="metric-value">{formatQuantity(units)}</p><p className="metric-detail"><span>filtered lines</span></p></div></div>
        <div className="card metric-card"><p className="metric-label">Inventory value</p><div><p className="metric-value">{formatMoney(stockValue)}</p><p className="metric-detail"><span>latest snapshot</span></p></div></div>
      </section>

      <section className="card">
        <div className="section-title">
          <div><h2>{compareBy === "organizations" ? "Organization trends" : "Category trends"}</h2><p className="muted">{scale === "indexed" && metric !== "margin" ? "Indexed to first non-zero value = 100." : `Daily ${metricLabels[metric].toLowerCase()}.`}</p></div>
          <span className="status neutral">{comparisonSeries.length} series</span>
        </div>
        <div className="chart-box comparison-chart">
          {canRenderComparison ? <MultiSeriesTrendChart data={comparisonData} series={comparisonSeries} metric={metric} scale={metric === "margin" ? "absolute" : scale} /> : <div className="empty-state"><strong>Select at least two categories</strong><p className="muted">Category comparison needs two or more series.</p><button className="button primary" onClick={() => setSelectedCategoryIds(dashboardData.categories.slice(0, 2).map((category) => category.id))}>Compare top categories</button></div>}
        </div>
      </section>

      {canRenderComparison ? <section className="grid two-col">
        <div className="card">
           <div className="section-title"><div><h2>{compareBy === "organizations" ? "Organizations" : "Categories"}</h2><p className="muted">{metric === "stockValue" ? "Ranked by latest inventory value." : metric === "margin" ? "Ranked by weighted period margin." : scale === "indexed" ? "Ranked by latest index value." : "Ranked by period total."}</p></div></div>
          <div className="chart-box"><RankingBarChart data={ranking} /></div>
        </div>
        <div className="card">
           <div className="section-title"><div><h2>Series summary</h2><p className="muted">Period value and first-to-last active-day change.</p></div></div>
          <div className="table-wrap">
            <table>
              <thead><tr><th>Series</th><th className="numeric">Period value</th><th className="numeric">Change</th></tr></thead>
              <tbody>{seriesValues.map((series) => {
                const { first, latest } = firstAndLastComparable(series.values);
                return <tr key={series.key}><td><span className="legend-dot" style={{ background: series.color }} />{series.label}</td><td className="numeric">{series.rankingValue.toLocaleString()}{metric === "margin" ? "%" : scale === "indexed" ? "" : " Ks"}</td><td className="numeric">{first === 0 ? "-" : `${(((latest - first) / first) * 100).toFixed(1)}%`}</td></tr>;
              })}</tbody>
            </table>
          </div>
        </div>
      </section> : null}

      <section className="card">
        <div className="section-title">
          <div><h2>Top items</h2><p className="muted">Revenue, units, margin, and price.</p></div>
          <span className="status neutral">{itemRows.length} rows</span>
        </div>
        <div className="table-wrap">
          <table>
            <thead><tr><th>Item</th><th>Organization</th><th className="numeric">Units</th><th className="numeric">Revenue</th><th className="numeric">Profit</th><th className="numeric">Margin</th><th className="numeric">Price</th></tr></thead>
            <tbody>
              {itemRows.map((row) => (
                <tr key={row.organizationItem.id}>
                  <td><strong>{row.masterItem?.name}</strong><br /><span className="tiny">{row.organizationItem.localSku}</span></td>
                  <td>{row.organization?.name}</td>
                  <td className="numeric">{formatQuantity(row.itemUnits)}</td>
                  <td className="numeric">{formatMoney(row.itemRevenue)}</td>
                  <td className="numeric">{formatMoney(row.itemRevenue - row.itemCost)}</td>
                  <td className="numeric">{percentage(row.marginValue)}</td>
                  <td className="numeric">{formatMoney(row.organizationItem.sellingPrice)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
