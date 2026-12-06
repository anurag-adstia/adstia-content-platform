import { createCmsClient } from '@adstia/sdk';
import { getEnv } from '@/env';

export const dynamic = 'force-dynamic';

/** Phase 0 placeholder. Replaced by host → site and path → page routing in phase 2. */
export default async function Home() {
  const cms = createCmsClient({ baseUrl: getEnv().CMS_URL });
  const cmsStatus = await cms.health().then(
    (health) => health.status,
    () => 'unreachable' as const,
  );

  return (
    <main style={{ fontFamily: 'system-ui', padding: 32 }}>
      <h1>Adstia content platform</h1>
      <p>
        Public web app is running. CMS status: <strong>{cmsStatus}</strong>
      </p>
    </main>
  );
}
