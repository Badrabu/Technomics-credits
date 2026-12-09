/**
 * Counterparty / tenant concentration for Tier B2.
 * Each bond lists the tenants (or offtakers) that fund its cash flow, as a share of that cash flow.
 * Shares must be sourced (see Tier 0.4); this module only does the math.
 */

export interface TenantShare {
  tenant: string;
  /** Percent of the bond's cash flow that depends on this tenant, 0 to 100. */
  sharePct: number;
}

export interface ExposureBond {
  id: string;
  ticker: string;
  parM: number;
  tenants: readonly TenantShare[];
}

export interface TenantExposure {
  tenant: string;
  /** Par-weighted dollars of debt (in $M) that depend on this tenant. */
  dependentParM: number;
  bondIds: string[];
}

/** Par (in $M) that depends on each tenant: sum of parM * sharePct/100. Sorted largest first. */
export function tenantExposure(bonds: readonly ExposureBond[]): TenantExposure[] {
  const map = new Map<string, TenantExposure>();
  for (const bond of bonds) {
    for (const t of bond.tenants) {
      if (!Number.isFinite(t.sharePct) || t.sharePct <= 0) continue;
      const entry = map.get(t.tenant) ?? { tenant: t.tenant, dependentParM: 0, bondIds: [] };
      entry.dependentParM += (bond.parM * Math.min(t.sharePct, 100)) / 100;
      if (!entry.bondIds.includes(bond.id)) entry.bondIds.push(bond.id);
      map.set(t.tenant, entry);
    }
  }
  return [...map.values()].sort((a, b) => b.dependentParM - a.dependentParM);
}

export interface TenantFailureImpact {
  bondId: string;
  /** Share of the bond's cash flow lost if the tenant fails, 0 to 100. */
  cashFlowLostPct: number;
}

/** "If tenant X fails": which bonds lose cash flow, and how much. Sorted worst first. */
export function tenantFailureImpact(bonds: readonly ExposureBond[], tenant: string): TenantFailureImpact[] {
  const out: TenantFailureImpact[] = [];
  for (const bond of bonds) {
    const total = bond.tenants.filter((t) => t.tenant === tenant).reduce((sum, t) => sum + t.sharePct, 0);
    if (total > 0) out.push({ bondId: bond.id, cashFlowLostPct: Math.min(total, 100) });
  }
  return out.sort((a, b) => b.cashFlowLostPct - a.cashFlowLostPct);
}

/** Herfindahl index of tenant concentration for one bond (0 to 10,000). Higher = more concentrated. */
export function tenantHhi(tenants: readonly TenantShare[]): number {
  const total = tenants.reduce((sum, t) => sum + Math.max(0, t.sharePct), 0);
  if (total <= 0) return 0;
  return tenants.reduce((sum, t) => sum + ((Math.max(0, t.sharePct) / total) * 100) ** 2, 0);
}
