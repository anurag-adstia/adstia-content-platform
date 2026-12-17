'use client';

import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';

/** Leaving the screen by a studio link: the screen decides (the editor saves first). */
export type LeaveGuard = (href: string) => void;

interface GuardStore {
  get: () => LeaveGuard | null;
  set: (guard: LeaveGuard | null) => void;
}

function guardStore(): GuardStore {
  let current: LeaveGuard | null = null;
  return {
    get: () => current,
    set: (guard) => {
      current = guard;
    },
  };
}

const GuardContext = createContext<GuardStore | null>(null);

/** Holds the guard of the screen inside the frame, if it set one. */
export function LeaveGuardProvider({ children }: { children: ReactNode }) {
  const [store] = useState(guardStore);
  return <GuardContext.Provider value={store}>{children}</GuardContext.Provider>;
}

/** The frame's links: `get()` is the screen's guard, if it set one. */
export function useLeaveGuardStore() {
  return useContext(GuardContext);
}

/** The screen's side: links in the frame call `leave` instead of navigating. */
export function useLeaveGuard(leave: LeaveGuard) {
  const store = useContext(GuardContext);
  const latest = useRef(leave);
  useEffect(() => {
    latest.current = leave;
  });
  useEffect(() => {
    if (!store) return;
    store.set((href) => latest.current(href));
    return () => store.set(null);
  }, [store]);
}
