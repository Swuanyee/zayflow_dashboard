import type { DashboardData, MasterItem, Organization, OrganizationItem } from "./types";

export type OrganizationMetric = {
  organization: Organization;
  revenue: number;
  grossProfit: number;
  margin: number;
  stockValue: number;
  gmroi: number;
  transactions: number;
  averageBasket: number;
  lowStockItems: number;
};

export type InventoryRow = {
  organization: Organization;
  locationName: string;
  item: MasterItem;
  organizationItem: OrganizationItem;
  quantity: number;
  stockValue: number;
  daysRemaining: number | null;
  lowStock: boolean;
};

export function organizationMetrics(data: DashboardData): OrganizationMetric[] {
  return data.organizations.map((organization) => {
    const sales = data.sales.filter((sale) => sale.organizationId === organization.id);
    const items = data.organizationItems.filter((item) => item.organizationId === organization.id);
    const revenue = sales.reduce((total, sale) => total + sale.grossTotal.minorUnits, 0);
    const cost = sales.reduce((total, sale) => total + sale.costTotal.minorUnits, 0);
    const stockValue = data.balances.reduce((total, balance) => {
      const organizationItem = items.find((item) => item.id === balance.organizationItemId);
      if (!organizationItem) return total;
      return total + (balance.quantity.microUnits / 1_000_000) * organizationItem.unitCost.minorUnits;
    }, 0);
    const lowStockItems = data.balances.filter((balance) => {
      const organizationItem = items.find((item) => item.id === balance.organizationItemId);
      return organizationItem ? balance.quantity.microUnits <= organizationItem.lowStockThreshold.microUnits : false;
    }).length;
    const grossProfit = revenue - cost;
    return {
      organization,
      revenue,
      grossProfit,
      margin: revenue === 0 ? 0 : grossProfit / revenue,
      stockValue,
      gmroi: stockValue === 0 ? 0 : grossProfit / stockValue,
      transactions: sales.length,
      averageBasket: sales.length === 0 ? 0 : revenue / sales.length,
      lowStockItems
    };
  });
}

export function inventoryRows(data: DashboardData): InventoryRow[] {
  return data.balances.map((balance) => {
    const organizationItem = data.organizationItems.find((item) => item.id === balance.organizationItemId);
    if (!organizationItem) throw new Error(`Missing organization item ${balance.organizationItemId}`);
    const organization = data.organizations.find((item) => item.id === organizationItem.organizationId);
    const item = data.masterItems.find((masterItem) => masterItem.id === organizationItem.masterItemId);
    const location = data.locations.find((candidate) => candidate.id === balance.locationId);
    if (!organization || !item || !location) throw new Error("Fixture data is inconsistent");
    const soldMicroUnits = data.saleLines
      .filter((line) => line.organizationItemId === organizationItem.id)
      .reduce((total, line) => total + line.quantity.microUnits, 0);
    const observedDays = Math.max(1, new Set(data.sales.map((sale) => sale.occurredAt.slice(0, 10))).size);
    const dailyVelocity = soldMicroUnits / 1_000_000 / observedDays;
    const quantity = balance.quantity.microUnits / 1_000_000;
    return {
      organization,
      locationName: location.name,
      item,
      organizationItem,
      quantity,
      stockValue: quantity * organizationItem.unitCost.minorUnits,
      daysRemaining: dailyVelocity === 0 ? null : quantity / dailyVelocity,
      lowStock: balance.quantity.microUnits <= organizationItem.lowStockThreshold.microUnits
    };
  });
}

export function categoryRevenue(data: DashboardData) {
  return data.categories.map((category) => {
    const itemIds = data.masterItems.filter((item) => item.categoryId === category.id).map((item) => item.id);
    const organizationItemIds = data.organizationItems
      .filter((item) => itemIds.includes(item.masterItemId))
      .map((item) => item.id);
    const revenue = data.saleLines
      .filter((line) => organizationItemIds.includes(line.organizationItemId))
      .reduce((total, line) => total + line.lineTotal.minorUnits, 0);
    return { name: category.name, revenue: revenue / 100 };
  }).filter((row) => row.revenue > 0);
}

export function salesByHour(data: DashboardData) {
  const buckets = new Map<string, number>();
  for (let hour = 0; hour < 24; hour += 1) {
    buckets.set(`${hour.toString().padStart(2, "0")}:00`, 0);
  }
  for (const sale of data.sales) {
    const hour = new Date(sale.occurredAt).getUTCHours().toString().padStart(2, "0") + ":00";
    buckets.set(hour, (buckets.get(hour) ?? 0) + sale.grossTotal.minorUnits / 100);
  }
  return Array.from(buckets.entries()).sort(([a], [b]) => a.localeCompare(b)).map(([hour, revenue]) => ({ hour, revenue }));
}

export function stockoutRisks(data: DashboardData) {
  return inventoryRows(data)
    .filter((row) => row.daysRemaining !== null && row.daysRemaining <= 14)
    .sort((a, b) => (a.daysRemaining ?? 999) - (b.daysRemaining ?? 999));
}
