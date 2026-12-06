import { describe, expect, it, vi } from 'vitest';
import { runDueCmsJobs } from './scheduled-publish.processor';

describe('runDueCmsJobs', () => {
  const env = { CMS_URL: 'http://cms.test', JOBS_RUN_SECRET: 's'.repeat(32) };

  it("calls Payload's job runner with the shared secret", async () => {
    const fetchMock = vi.fn(async (_input: URL | string | Request, _init?: RequestInit) =>
      Response.json({ message: 'ok', noJobsRemaining: true }),
    );
    expect(await runDueCmsJobs(env, fetchMock)).toMatchObject({ noJobsRemaining: true });
    const [url, init] = fetchMock.mock.calls[0]!;
    expect(String(url)).toBe('http://cms.test/api/payload-jobs/run?allQueues=true&limit=100');
    expect(init?.headers).toEqual({ Authorization: `Bearer ${'s'.repeat(32)}` });
  });

  it('throws when the CMS refuses', async () => {
    const fetchMock = vi.fn(async () => Response.json({ message: 'Forbidden' }, { status: 403 }));
    await expect(runDueCmsJobs(env, fetchMock)).rejects.toThrow('403: Forbidden');
  });
});
