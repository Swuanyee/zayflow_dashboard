"use client";

import * as React from "react";
import { dashboardData } from "@/lib/mock-data";

export function CatalogWorkspace() {
  const [categoryId, setCategoryId] = React.useState("all");
  const [query, setQuery] = React.useState("");
  const normalizedQuery = query.trim().toLowerCase();
  const items = dashboardData.masterItems.filter((item) => {
    const matchesCategory = categoryId === "all" || item.categoryId === categoryId;
    const searchable = [item.name, item.canonicalSku, item.barcodes.join(" ")].join(" ").toLowerCase();
    return matchesCategory && (!normalizedQuery || searchable.includes(normalizedQuery));
  });

  return (
    <section className="category-workspace">
      <aside className="panel">
        <div className="section-title"><div><h2>Categories</h2><p className="muted">Master-list grouping</p></div></div>
        <div className="category-list">
          <button className={`category-tab ${categoryId === "all" ? "active" : ""}`} onClick={() => setCategoryId("all")}><span>All items</span><strong>{dashboardData.masterItems.length}</strong></button>
          {dashboardData.categories.map((category) => {
            const count = dashboardData.masterItems.filter((item) => item.categoryId === category.id).length;
            return <button key={category.id} className={`category-tab ${categoryId === category.id ? "active" : ""}`} onClick={() => setCategoryId(category.id)}><span>{category.name}</span><strong>{count}</strong></button>;
          })}
        </div>
      </aside>

      <section className="card">
        <div className="section-title">
          <div><h2>Items</h2><p className="muted">Catalog items and organization assignments.</p></div>
          <span className="status neutral">{items.length} visible</span>
        </div>
        <div className="filterbar" style={{ marginBottom: 12 }}>
          <input className="input" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search catalog items" aria-label="Search catalog" />
          <button className="button primary">Add master item</button>
          <button className="button ghost">Bulk assign</button>
        </div>
        <div className="table-wrap">
          <table>
            <thead><tr><th>Item</th><th>Category</th><th>Barcode</th><th className="numeric">Assignments</th><th>Status</th></tr></thead>
            <tbody>
              {items.map((item) => {
                const category = dashboardData.categories.find((candidate) => candidate.id === item.categoryId);
                const assignments = dashboardData.organizationItems.filter((assignment) => assignment.masterItemId === item.id);
                return (
                  <tr key={item.id}>
                    <td><strong>{item.name}</strong><br /><span className="tiny">{item.canonicalSku} · {item.unitName}</span></td>
                    <td>{category?.name}</td>
                    <td>{item.barcodes.join(", ")}</td>
                    <td className="numeric">{assignments.length}</td>
                    <td><span className={assignments.length === dashboardData.organizations.length ? "status" : "status warning"}>{assignments.length === dashboardData.organizations.length ? "Fully assigned" : "Partial"}</span></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </section>
  );
}
