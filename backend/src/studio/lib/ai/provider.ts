import 'server-only';

import { env } from '@/env';

import { mockProvider } from './mock-provider';
import { openRouterProvider } from './openrouter';
import type { AiProvider } from './types';

/**
 * The one place that decides who answers (studio-ai.md §3): OpenRouter when its key is set
 * (studio-ai-knowledge.md §6), else the mock. Keys stay on the server; the UI does not change.
 */
export function aiProvider(): AiProvider {
  if (env.OPENROUTER_API_KEY) {
    return openRouterProvider({ apiKey: env.OPENROUTER_API_KEY, models: env.AI_MODELS });
  }
  return mockProvider();
}

/** The STUDIO_AI switch: off hides the AI UI and makes the AI actions refuse. */
export const aiEnabled = (): boolean => env.STUDIO_AI;
