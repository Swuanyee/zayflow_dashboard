import type { Money, Quantity } from "./types";

export function money(minorUnits: number): Money {
  return { currency: "MMK", minorUnits };
}

export function quantity(units: number): Quantity {
  return { microUnits: Math.round(units * 1_000_000) };
}

export function formatMoney(value: Money | number): string {
  const minorUnits = typeof value === "number" ? value : value.minorUnits;
  const majorUnits = minorUnits / 100;
  return `${new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 }).format(majorUnits)} Ks`;
}

export function formatCompactMoney(value: Money | number): string {
  const minorUnits = typeof value === "number" ? value : value.minorUnits;
  const majorUnits = minorUnits / 100;
  return `${new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 }).format(majorUnits)} Ks`;
}

export function formatQuantity(value: Quantity | number): string {
  const microUnits = typeof value === "number" ? value : value.microUnits;
  const units = microUnits / 1_000_000;
  return new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 }).format(units);
}

export function formatUnits(units: number): string {
  return new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 }).format(units);
}

export function percentage(value: number): string {
  return `${new Intl.NumberFormat("en-US", { maximumFractionDigits: 1 }).format(value * 100)}%`;
}
