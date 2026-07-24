export type UUID = string;

export type Money = {
  currency: "MMK";
  minorUnits: number;
};

export type Quantity = {
  microUnits: number;
};

export type Organization = {
  id: UUID;
  name: string;
  code: string;
  city: string;
  status: "active" | "paused";
};

export type Location = {
  id: UUID;
  organizationId: UUID;
  code: string;
  name: string;
  city: string;
};

export type Category = {
  id: UUID;
  name: string;
  parentId?: UUID;
};

export type MasterItem = {
  id: UUID;
  categoryId: UUID;
  name: string;
  canonicalSku: string;
  unitName: string;
  barcodes: string[];
};

export type OrganizationItem = {
  id: UUID;
  organizationId: UUID;
  masterItemId: UUID;
  localSku: string;
  status: "active" | "archived";
  unitCost: Money;
  sellingPrice: Money;
  lowStockThreshold: Quantity;
  allowNegativeStock: boolean;
};

export type InventoryBalance = {
  organizationItemId: UUID;
  locationId: UUID;
  quantity: Quantity;
  updatedAt: string;
};

export type InventoryDailySnapshot = {
  organizationItemId: UUID;
  locationId: UUID;
  snapshotDate: string;
  quantity: Quantity;
  inventoryValue: Money;
};

export type Sale = {
  id: UUID;
  organizationId: UUID;
  locationId: UUID;
  receiptNumber: string;
  occurredAt: string;
  paymentMethod: "cash" | "qr";
  grossTotal: Money;
  costTotal: Money;
  itemCount: number;
};

export type SaleLine = {
  id: UUID;
  saleId: UUID;
  organizationItemId: UUID;
  quantity: Quantity;
  lineTotal: Money;
  costTotal: Money;
};

export type SyncDevice = {
  id: UUID;
  organizationId: UUID;
  locationId: UUID;
  label: string;
  platform: "ios";
  lastSequence: number;
  lastSeenAt?: string;
  status: "active" | "disabled";
};

export type SyncEvent = {
  eventId: UUID;
  deviceId: UUID;
  sequence: number;
  type: "sale.completed" | "inventory.opening" | "inventory.adjusted" | "catalog.pulled";
  status: "accepted" | "processed" | "rejected";
  occurredAt: string;
  processedAt?: string;
  error?: string;
};

export type DashboardData = {
  organizations: Organization[];
  locations: Location[];
  categories: Category[];
  masterItems: MasterItem[];
  organizationItems: OrganizationItem[];
  balances: InventoryBalance[];
  inventoryDailySnapshots: InventoryDailySnapshot[];
  sales: Sale[];
  saleLines: SaleLine[];
  devices: SyncDevice[];
  syncEvents: SyncEvent[];
};
