"use client";

import { Check, ChevronDown } from "lucide-react";

type Option = {
  id: string;
  label: string;
  shortLabel?: string;
};

export function MultiSelectFilter({
  label,
  options,
  selectedIds,
  onChange,
  emptyLabel = "All"
}: {
  label: string;
  options: Option[];
  selectedIds: string[];
  onChange: (ids: string[]) => void;
  emptyLabel?: string;
}) {
  const selected = new Set(selectedIds);
  const summary = selectedIds.length === 0
    ? emptyLabel
    : selectedIds.length === 1
      ? options.find((option) => option.id === selectedIds[0])?.shortLabel ?? options.find((option) => option.id === selectedIds[0])?.label ?? "1 selected"
      : `${selectedIds.length} selected`;

  return (
    <div className="filter-control">
      <span className="filter-label">{label}</span>
      <details className="filter-menu">
        <summary className="filter-trigger">
          <span>{summary}</span>
          <ChevronDown size={15} aria-hidden="true" />
        </summary>
        <div className="filter-popover">
          <div className="filter-popover-header">
            <strong>{label}</strong>
            <div>
              <button type="button" onClick={() => onChange(options.map((option) => option.id))}>All</button>
              <button type="button" onClick={() => onChange([])}>Clear</button>
            </div>
          </div>
          <div className="filter-options">
            {options.map((option) => {
              const active = selected.has(option.id);
              return (
                <label className={`filter-option ${active ? "active" : ""}`} key={option.id}>
                  <input
                    type="checkbox"
                    checked={active}
                    onChange={() => onChange(active ? selectedIds.filter((id) => id !== option.id) : [...selectedIds, option.id])}
                  />
                  <span className="filter-check">{active ? <Check size={13} /> : null}</span>
                  <span>{option.label}</span>
                </label>
              );
            })}
          </div>
        </div>
      </details>
    </div>
  );
}
