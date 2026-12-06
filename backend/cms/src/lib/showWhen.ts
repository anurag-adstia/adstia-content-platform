import { evaluateShowRule, type ShowRule } from '@adstia/blocks';
import type { Condition } from 'payload';

/**
 * The rule rides on the condition function itself, under a global symbol: Next bundles this
 * module more than once (Payload's config in one bundle, the studio's views in another), and a
 * module-level map would only know the conditions of its own copy.
 */
const RULE = Symbol.for('adstia.showWhen.rule');
type Tagged = Condition & { [RULE]?: ShowRule };

/**
 * An `admin.condition` built from a declarative rule. Use it for every conditional field: the
 * studio cannot run functions, so it reads the rule back (`showRuleOf`) from the schema endpoint.
 * The schema contract test fails on any condition written as a bare function.
 */
export function showWhen(rule: ShowRule): Condition {
  const condition: Tagged = (data, siblingData) =>
    evaluateShowRule(rule, data as Record<string, unknown>, siblingData as Record<string, unknown>);
  condition[RULE] = rule;
  return condition;
}

/** The rule a condition was built from, or undefined for a bare function. */
export const showRuleOf = (condition: unknown): ShowRule | undefined =>
  typeof condition === 'function' ? (condition as Tagged)[RULE] : undefined;
