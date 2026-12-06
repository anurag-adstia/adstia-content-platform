import type { Config } from '@adstia/types';

declare module 'payload' {
  // Declaration merging is how Payload picks up the generated types; it must be an interface.
  // eslint-disable-next-line @typescript-eslint/no-empty-object-type
  export interface GeneratedTypes extends Config {}
}
