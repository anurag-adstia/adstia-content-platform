import 'server-only';

import { env } from '@/env';

import { mockProvider } from './mock-provider';
import type { AiProvider } from './types';

/**
 * The one place that decides who answers (studio-ai.md §3). Today the mock; when the AI backend
 * exists, return its client here (keys stay on the server) and nothing in the UI changes.
 */
export function aiProvider(): AiProvider {
  return mockProvider();
}

/** The STUDIO_AI switch: off hides the AI UI and makes the AI actions refuse. */
export const aiEnabled = (): boolean => env.STUDIO_AI;
