import { evaluateShowRule, type ShowRule } from '@adstia/blocks';
import type { Condition } from 'payload';

const rules = new WeakMap<Condition, ShowRule>();

/**
 * An `admin.condition` built from a declarative rule. Use it for every conditional field: the
 * studio cannot run functions, so it reads the rule back (`showRuleOf`) from the schema endpoint.
 * The schema contract test fails on any condition written as a bare function.
 */
export function showWhen(rule: ShowRule): Condition {
  const condition: Condition = (data, siblingData) =>
    evaluateShowRule(rule, data as Record<string, unknown>, siblingData as Record<string, unknown>);
  rules.set(condition, rule);
  return condition;
}

/** The rule a condition was built from, or undefined for a bare function. */
export const showRuleOf = (condition: unknown): ShowRule | undefined =>
  typeof condition === 'function' ? rules.get(condition as Condition) : undefined;
