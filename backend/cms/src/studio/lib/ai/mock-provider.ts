import { mockAssist, mockContent, mockPlan } from './mock';
import { mockFill } from './fill';
import { mockEdit, mockExact } from './mock-edit';
import type { AiProvider } from './types';

/** The sample provider (studio-ai.md §3): the mocks, with a delay standing in for a model's. */

const DEFAULT_DELAY_MS = 900;

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export function mockProvider(delayMs = DEFAULT_DELAY_MS): AiProvider {
  return {
    sample: true,
    models: () => [],
    async planPage(brief) {
      await wait(delayMs);
      return mockPlan(brief);
    },
    async writePage(brief, plan) {
      // Writing takes longer than planning, as it will with a model.
      await wait(delayMs * 1.5);
      return mockContent(brief, plan);
    },
    async assistText(request) {
      // One field: quicker than a page.
      await wait(delayMs * 0.6);
      return mockAssist(request);
    },
    async editPage(request, context) {
      await wait(delayMs * 1.2);
      return request.exact ? mockExact(context) : mockEdit(request);
    },
    async fillTemplate(request) {
      await wait(delayMs);
      return mockFill(request);
    },
  };
}
