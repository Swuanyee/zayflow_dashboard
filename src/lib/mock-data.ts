import { money, quantity } from "./format";
import type { Category, DashboardData, InventoryDailySnapshot, Location, MasterItem, Organization, OrganizationItem, Sale, SaleLine, SyncDevice, SyncEvent } from "./types";

function uuid(namespace: number, sequence: number) {
  return `${String(namespace).padStart(8, "0")}-0000-4000-8000-${String(sequence).padStart(12, "0")}`;
}

const organizations: Organization[] = [
  { id: uuid(20000000, 1), name: "ZayFlow Demo Store", code: "DEMO", city: "Yangon", status: "active" },
  { id: uuid(20000000, 2), name: "Mingalar Mini Mart", code: "MGL", city: "Mandalay", status: "active" },
  { id: uuid(20000000, 3), name: "Ayar Convenience", code: "AYR", city: "Pathein", status: "active" },
  { id: uuid(20000000, 4), name: "Shwe Zay Corner", code: "SHW", city: "Naypyidaw", status: "active" }
];

const locations: Location[] = [
  { id: uuid(21000000, 1), organizationId: organizations[0].id, code: "YGN-MAIN", name: "Yangon Main", city: "Yangon" },
  { id: uuid(21000000, 2), organizationId: organizations[0].id, code: "HLEDAN", name: "Hledan Express", city: "Yangon" },
  { id: uuid(21000000, 3), organizationId: organizations[1].id, code: "MDY-35", name: "Mandalay 35th Street", city: "Mandalay" },
  { id: uuid(21000000, 4), organizationId: organizations[2].id, code: "PTN-RIVER", name: "Pathein Riverfront", city: "Pathein" },
  { id: uuid(21000000, 5), organizationId: organizations[3].id, code: "NPT-JCT", name: "NPT Junction", city: "Naypyidaw" }
];

const categories: Category[] = [
  { id: uuid(30000000, 1), name: "Rice and Staples" },
  { id: uuid(30000000, 2), name: "Instant Food" },
  { id: uuid(30000000, 3), name: "Coffee and Beverages" },
  { id: uuid(30000000, 4), name: "Household Cleaning" },
  { id: uuid(30000000, 5), name: "Personal Care" },
  { id: uuid(30000000, 6), name: "Dairy and Eggs" },
  { id: uuid(30000000, 7), name: "Baby Products" },
  { id: uuid(30000000, 8), name: "Snacks" }
];

const masterItems: MasterItem[] = [
  { id: uuid(10000000, 1), categoryId: categories[0].id, name: "City Selection Paw San Hmwe 26.4KG", canonicalSku: "DEMO-RICE-001", unitName: "bag", barcodes: ["ZF-DEMO-000001"] },
  { id: uuid(10000000, 2), categoryId: categories[1].id, name: "Nom Nom Instant Noodle Tom Yum 120G", canonicalSku: "DEMO-NOODLE-001", unitName: "pack", barcodes: ["ZF-DEMO-000002"] },
  { id: uuid(10000000, 3), categoryId: categories[2].id, name: "We Coffee 2Plus1 440G", canonicalSku: "DEMO-COFFEE-001", unitName: "pack", barcodes: ["ZF-DEMO-000004"] },
  { id: uuid(10000000, 4), categoryId: categories[3].id, name: "Elan Detergent Powder 2.5KG", canonicalSku: "DEMO-DETERGENT-001", unitName: "bag", barcodes: ["ZF-DEMO-000010"] },
  { id: uuid(10000000, 5), categoryId: categories[4].id, name: "Enjoy Toothpaste Gum Care 80G", canonicalSku: "DEMO-TOOTHPASTE-001", unitName: "tube", barcodes: ["ZF-DEMO-000015"] },
  { id: uuid(10000000, 6), categoryId: categories[5].id, name: "Chiang Mai UHT Fresh Milk 180ML x 4", canonicalSku: "DEMO-MILK-001", unitName: "pack", barcodes: ["ZF-DEMO-000006"] },
  { id: uuid(10000000, 7), categoryId: categories[5].id, name: "Htet Myanmar Chicken Eggs 8 Pieces", canonicalSku: "DEMO-EGGS-001", unitName: "tray", barcodes: ["ZF-DEMO-000008"] },
  { id: uuid(10000000, 8), categoryId: categories[6].id, name: "Baby Angel Diaper Pant 2XL 50 Pieces", canonicalSku: "DEMO-DIAPER-001", unitName: "pack", barcodes: ["ZF-DEMO-000016"] },
  { id: uuid(10000000, 9), categoryId: categories[7].id, name: "Candy Land Arguu Lollipop 20 PCS", canonicalSku: "DEMO-SNACK-001", unitName: "pack", barcodes: ["ZF-DEMO-000009"] },
  { id: uuid(10000000, 10), categoryId: categories[2].id, name: "Ovaltine 3 in 1 Malted Milk 600G", canonicalSku: "DEMO-MALT-001", unitName: "pack", barcodes: ["ZF-DEMO-000005"] },
  { id: uuid(10000000, 11), categoryId: categories[0].id, name: "Ah May Htwar Peanut Oil 2L", canonicalSku: "DEMO-OIL-001", unitName: "bottle", barcodes: ["ZF-DEMO-000003"] },
  { id: uuid(10000000, 12), categoryId: categories[3].id, name: "Pure Zone Laundry Detergent 1L", canonicalSku: "DEMO-DETERGENT-002", unitName: "bottle", barcodes: ["ZF-DEMO-000011"] }
];

const baseCosts = [8_400_000, 165_000, 1_180_000, 2_210_000, 300_000, 1_120_000, 430_000, 3_740_000, 1_320_000, 2_810_000, 2_350_000, 1_570_000];
const basePrices = [9_250_000, 220_000, 1_410_000, 2_670_000, 382_500, 1_340_000, 520_000, 4_450_000, 1_600_000, 3_130_000, 2_630_000, 1_950_000];

const organizationItems: OrganizationItem[] = organizations.flatMap((organization, orgIndex) => {
  const enabledCount = orgIndex === 0 ? masterItems.length : masterItems.length - ((orgIndex + 1) % 3);
  return masterItems.slice(0, enabledCount).map((item, itemIndex) => {
    const priceMultiplier = 1 + ((orgIndex - 1) * 0.035) + ((itemIndex % 3) * 0.015);
    const costMultiplier = 1 + (orgIndex * 0.012);
    return {
      id: orgIndex === 0 ? item.id : uuid(40000000 + orgIndex, itemIndex + 1),
      organizationId: organization.id,
      masterItemId: item.id,
      localSku: `${organization.code}-${item.canonicalSku.replace("DEMO-", "")}`,
      status: "active",
      unitCost: money(Math.round(baseCosts[itemIndex] * costMultiplier)),
      sellingPrice: money(Math.round(basePrices[itemIndex] * priceMultiplier)),
      lowStockThreshold: quantity([5, 24, 10, 6, 12, 12, 12, 4, 10, 10, 8, 6][itemIndex]),
      allowNegativeStock: itemIndex % 4 !== 0
    } satisfies OrganizationItem;
  });
});

const balances = organizationItems.flatMap((organizationItem, index) => {
  const orgLocations = locations.filter((location) => location.organizationId === organizationItem.organizationId);
  return orgLocations.map((location, locationIndex) => ({
    organizationItemId: organizationItem.id,
    locationId: location.id,
    quantity: quantity(3 + ((index * 11 + locationIndex * 7) % 84)),
    updatedAt: "2026-07-23T08:35:00Z"
  }));
});

const sales: Sale[] = [];
const saleLines: SaleLine[] = [];
const start = Date.UTC(2026, 5, 24, 2, 0, 0);
const snapshotStart = Date.UTC(2026, 5, 24, 0, 0, 0);
let saleSequence = 1;
let lineSequence = 1;

for (let day = 0; day < 30; day += 1) {
  organizations.forEach((organization, orgIndex) => {
    const orgLocations = locations.filter((location) => location.organizationId === organization.id);
    const orgItems = organizationItems.filter((item) => item.organizationId === organization.id);
    const transactions = 2 + ((day + orgIndex) % 4);

    for (let tx = 0; tx < transactions; tx += 1) {
      const location = orgLocations[(day + tx) % orgLocations.length];
      const lineCount = 1 + ((day + tx + orgIndex) % 3);
      let gross = 0;
      let cost = 0;
      let itemCount = 0;
      const saleId = uuid(50000000, saleSequence);

      for (let line = 0; line < lineCount; line += 1) {
        const organizationItem = orgItems[(day * 3 + tx * 2 + line + orgIndex) % orgItems.length];
        const units = 1 + ((day + tx + line) % 4);
        const lineTotal = organizationItem.sellingPrice.minorUnits * units;
        const lineCost = organizationItem.unitCost.minorUnits * units;
        gross += lineTotal;
        cost += lineCost;
        itemCount += units;
        saleLines.push({
          id: uuid(51000000, lineSequence),
          saleId,
          organizationItemId: organizationItem.id,
          quantity: quantity(units),
          lineTotal: money(lineTotal),
          costTotal: money(lineCost)
        });
        lineSequence += 1;
      }

      const occurredAt = new Date(start + day * 86_400_000 + (tx * 2 + orgIndex) * 3_600_000).toISOString();
      sales.push({
        id: saleId,
        organizationId: organization.id,
        locationId: location.id,
        receiptNumber: `ZF-${organization.code}-2026-${String(saleSequence).padStart(8, "0")}`,
        occurredAt,
        paymentMethod: (day + tx + orgIndex) % 3 === 0 ? "qr" : "cash",
        grossTotal: money(gross),
        costTotal: money(cost),
        itemCount
      });
      saleSequence += 1;
    }
  });
}

const inventoryDailySnapshots: InventoryDailySnapshot[] = organizationItems.flatMap((organizationItem, itemIndex) => {
  const orgLocations = locations.filter((location) => location.organizationId === organizationItem.organizationId);
  return orgLocations.flatMap((location, locationIndex) =>
    Array.from({ length: 30 }, (_, day) => {
      const opening = 32 + ((itemIndex * 13 + locationIndex * 9) % 58);
      const received = day % (5 + (itemIndex % 4)) === 0 ? 18 + (itemIndex % 7) : 0;
      const sold = 1 + ((day + itemIndex + locationIndex) % 6);
      const seasonal = Math.round(Math.sin((day + itemIndex) / 4) * 6);
      const units = Math.max(0, opening + received + seasonal - sold * Math.max(1, day / 4));
      return {
        organizationItemId: organizationItem.id,
        locationId: location.id,
        snapshotDate: new Date(snapshotStart + day * 86_400_000).toISOString().slice(0, 10),
        quantity: quantity(units),
        inventoryValue: money(Math.round(units * organizationItem.unitCost.minorUnits))
      } satisfies InventoryDailySnapshot;
    })
  );
});

const devices: SyncDevice[] = locations.map((location, index) => ({
  id: uuid(60000000, index + 1),
  organizationId: location.organizationId,
  locationId: location.id,
  label: index === 0 ? "iPhone Register 01" : `${location.name} Register`,
  platform: "ios",
  lastSequence: 120 + index * 17,
  lastSeenAt: new Date(Date.UTC(2026, 6, 23, 7, 40 - index * 9, 0)).toISOString(),
  status: index === 4 ? "disabled" : "active"
}));

const syncEvents: SyncEvent[] = devices.flatMap((device, deviceIndex) =>
  Array.from({ length: 8 }, (_, eventIndex) => ({
    eventId: uuid(70000000 + deviceIndex, eventIndex + 1),
    deviceId: device.id,
    sequence: device.lastSequence - eventIndex,
    type: eventIndex % 5 === 0 ? "inventory.adjusted" : "sale.completed",
    status: eventIndex === 6 && deviceIndex === 2 ? "rejected" : "processed",
    occurredAt: new Date(Date.UTC(2026, 6, 23, 7, 30 - eventIndex * 3 - deviceIndex * 6, 0)).toISOString(),
    processedAt: new Date(Date.UTC(2026, 6, 23, 7, 31 - eventIndex * 3 - deviceIndex * 6, 0)).toISOString(),
    error: eventIndex === 6 && deviceIndex === 2 ? "Duplicate device sequence" : undefined
  } satisfies SyncEvent))
);

export const dashboardData: DashboardData = {
  organizations,
  locations,
  categories,
  masterItems,
  organizationItems,
  balances,
  inventoryDailySnapshots,
  sales,
  saleLines,
  devices,
  syncEvents
};
