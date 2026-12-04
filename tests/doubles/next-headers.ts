/** Test double for "next/headers" (aliased in vitest.config.ts): draft mode is off. */
export const draftMode = async () => ({ isEnabled: false, enable() {}, disable() {} });
