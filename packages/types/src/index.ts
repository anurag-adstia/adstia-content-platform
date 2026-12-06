/** Shared contracts between backend and frontend. Generated Payload types are added in phase 1. */

export type ServiceName = 'cms' | 'api' | 'worker' | 'web';

export type DependencyStatus = 'up' | 'down';

/** Response body of every service's health endpoint. */
export interface HealthStatus {
  service: ServiceName;
  /** `ok` when every dependency is up. */
  status: 'ok' | 'degraded';
  checks: Record<string, DependencyStatus>;
  version: string;
  time: string;
}
