# ZayFlow Superadmin

Controller dashboard for ZayFlow superadmins: organization provisioning, master catalog, cross-organization analytics, sync visibility, and moderation.

## Stack

- Next.js App Router with TypeScript
- Supabase PostgreSQL, Auth, migrations, and row-level security
- Recharts for analytics visualization
- Zod for sync API validation
- npm and Node 22

## Local Setup

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

The app currently renders from typed fixture data so UI work can continue before a Supabase project is provisioned. The fixture covers 30 days of sales across multiple organizations, locations, categories, devices, stock balances, and sync events so analytics can be explored locally.

## Supabase

The migration under `supabase/migrations` defines the production data model:

- Admin allowlist profiles
- Organizations and locations
- Master catalog categories and items
- Organization-specific item overrides for SKU, cost, price, stock policy, and reorder threshold
- Append-only inventory movements and maintained inventory balances
- Sales, sale lines, and payments
- iOS devices and idempotent sync events
- Daily inventory snapshots, price history, and audit events

To run Supabase locally, install the Supabase CLI and run:

```bash
npx supabase start
npx supabase db reset
```

Copy the local anon and service-role keys into `.env.local` based on `.env.example`.

## Sync API

All device sync routes are versioned under `/api/sync/v1`.

- `GET /api/sync/v1/health`: connectivity and protocol check
- `POST /api/sync/v1/bootstrap`: initial organization, location, catalog, and balance state
- `POST /api/sync/v1/push`: batch upload of immutable device events
- `GET /api/sync/v1/pull`: incremental catalog/configuration changes

If `SYNC_SHARED_SECRET` is set, device requests must include:

```http
Authorization: Bearer <SYNC_SHARED_SECRET>
```

### Push Envelope

```json
{
  "protocolVersion": 1,
  "deviceId": "60000000-0000-4000-8000-000000000001",
  "organizationId": "20000000-0000-4000-8000-000000000001",
  "locationId": "21000000-0000-4000-8000-000000000001",
  "events": [
    {
      "eventId": "70000000-0000-4000-8000-000000000001",
      "type": "sale.completed",
      "deviceId": "60000000-0000-4000-8000-000000000001",
      "organizationId": "20000000-0000-4000-8000-000000000001",
      "locationId": "21000000-0000-4000-8000-000000000001",
      "sequence": 43,
      "occurredAt": "2026-07-23T08:35:40Z",
      "payload": {
        "saleId": "50000000-0000-4000-8000-000000000001",
        "receiptNumber": "ZF-DEMO-IPHN01-2026-00000043",
        "occurredAt": "2026-07-23T08:35:40Z",
        "paymentMethod": "cash",
        "grossTotal": { "currency": "MMK", "minorUnits": 2630000 },
        "discountTotal": { "currency": "MMK", "minorUnits": 0 },
        "amountTendered": { "currency": "MMK", "minorUnits": 3000000 },
        "change": { "currency": "MMK", "minorUnits": 370000 },
        "lines": [
          {
            "organizationItemId": "10000000-0000-4000-8000-000000000001",
            "productName": "City Selection Paw San Hmwe 26.4KG",
            "sku": "RICE-PSH-26",
            "quantity": { "microUnits": 1000000 },
            "unitPrice": { "currency": "MMK", "minorUnits": 2630000 },
            "unitCost": { "currency": "MMK", "minorUnits": 2350000 },
            "lineTotal": { "currency": "MMK", "minorUnits": 2630000 }
          }
        ]
      }
    }
  ]
}
```

Money uses integer minor units. Quantity uses integer micro-units. Event IDs are globally idempotent, and each device must also send a monotonic `sequence`.

## Analytics Included

- Sales turnover
- Gross margin
- Current stock value
- Low-stock count
- Organization comparison
- Category revenue mix
- Sales-by-hour foundation
- GMROI
- Average basket
- Stockout risk
- Price comparison
- Sync freshness and sequence visibility

The `/analytics` page is interactive: change organization selection, category, reporting period, metric, comparison dimension, and scale to update multi-series trends, rankings, KPI cards, and item-level comparison rows. Organization trends show an aggregate line when no organization is selected; selecting one or more organizations renders those organizations as separate trend lines. Category trends start empty and require manual category selection. Inventory-value trends use typed daily snapshot fixtures instead of repeating the current balance.

## Next Implementation Steps

1. Replace fixture reads with Supabase queries behind the same page components.
2. Add Supabase Auth screens and admin allowlist management.
3. Add server-side event processing for `sale.completed` into `sales`, `sale_lines`, `payments`, and inventory movements.
4. Add iOS upload against `POST /api/sync/v1/push`.
5. Add Playwright coverage for dashboard workflows.
