import { describe, expect, it } from 'vitest';
import { planMove } from './redirects';

describe('planMove', () => {
  it('creates a redirect for a first move', () => {
    expect(planMove([], '/a', '/b')).toEqual({
      create: { from: '/a', to: '/b' },
      update: [],
      remove: [],
    });
  });

  it('does nothing when the path is unchanged', () => {
    expect(planMove([{ id: 1, from: '/x', to: '/a' }], '/a', '/a')).toEqual({
      create: null,
      update: [],
      remove: [],
    });
  });

  it('points older redirects at the new path instead of chaining', () => {
    const plan = planMove([{ id: 1, from: '/old', to: '/a' }], '/a', '/b');
    expect(plan.update).toEqual([{ id: 1, to: '/b' }]);
    expect(plan.create).toEqual({ from: '/a', to: '/b' });
  });

  it('removes a redirect away from the new path, and the loop it would create', () => {
    // /b used to redirect to /a; now the page moves back to /b.
    const plan = planMove([{ id: 1, from: '/b', to: '/a' }], '/a', '/b');
    expect(plan.remove).toEqual([1]);
    expect(plan.update).toEqual([]);
    expect(plan.create).toEqual({ from: '/a', to: '/b' });
  });

  it('reuses an existing redirect from the old path', () => {
    const plan = planMove([{ id: 7, from: '/a', to: '/elsewhere' }], '/a', '/b');
    expect(plan.create).toBeNull();
    expect(plan.update).toEqual([{ id: 7, to: '/b' }]);
  });
});
