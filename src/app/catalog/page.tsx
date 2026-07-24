import { AppShell } from "@/components/AppShell";
import { CatalogWorkspace } from "@/components/CatalogWorkspace";

export default function CatalogPage() {
  return (
    <AppShell active="/catalog">
      <div className="page-header">
        <div>
          <h1>Master Catalog</h1>
          <p className="muted page-description">Shared items and organization assignments.</p>
        </div>
        <div className="toolbar"><button className="button primary">Add item</button><button className="button ghost">Assign to organization</button></div>
      </div>
      <CatalogWorkspace />
    </AppShell>
  );
}
