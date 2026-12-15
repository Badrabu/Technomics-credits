import { useMemo } from 'react';
import {
  can as canEntitlement,
  hasRoom as hasRoomEntitlement,
  limitFor as limitForEntitlement,
  normalizePlan,
  type Feature,
  type Plan,
  type PlanLimits,
} from '../core/entitlements';

export function usePlan(rawPlan: unknown) {
  return useMemo(() => {
    const plan: Plan = normalizePlan(rawPlan);
    return {
      plan,
      can: (feature: Feature) => canEntitlement(plan, feature),
      limitFor: (key: keyof PlanLimits) => limitForEntitlement(plan, key),
      hasRoom: (key: keyof PlanLimits, current: number) => hasRoomEntitlement(plan, key, current),
    };
  }, [rawPlan]);
}
