/** Test double for "next/headers" (aliased in vitest.config.ts). */
export const draftMode = async () => ({ isEnabled: false, enable() {}, disable() {} });
export const headers = async () => new Headers({ host: 'affordableplans.localhost:3000' });
