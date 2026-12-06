import { useSyncExternalStore } from 'react';

const subscribeNever = () => () => {};

/**
 * False on the server and during hydration, true afterwards. For output that may only differ
 * once the page runs in the browser (locale formatting, client-only widgets), without a
 * hydration mismatch and without setting state in an effect.
 */
export function useHasMounted(): boolean {
  return useSyncExternalStore(
    subscribeNever,
    () => true,
    () => false,
  );
}
