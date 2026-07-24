import { AppShell } from "@/components/AppShell";
import { AnalyticsExplorer } from "@/components/AnalyticsExplorer";

export default function AnalyticsPage() {
  return (
    <AppShell active="/analytics">
      <div className="page-header">
        <div>
          <h1>Analytics</h1>
          <p className="muted page-description">Sales, margin, inventory, and pricing.</p>
        </div>
      </div>
      <AnalyticsExplorer />
    </AppShell>
  );
}
