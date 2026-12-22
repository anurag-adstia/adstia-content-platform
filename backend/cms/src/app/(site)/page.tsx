import config from '@payload-config';
import { headers } from 'next/headers';
import Link from 'next/link';
import { getPayload } from 'payload';

/**
 * The CMS's front door at `/`: what the platform is, whether it is up, and the way in. Signed-in
 * users get the studio and dashboard; everyone else gets Sign in. Nothing about the content
 * itself is shown, since this page is public.
 */

// Signed-in state and the database check are per request.
export const dynamic = 'force-dynamic';

const FEATURES = [
  {
    title: 'Pages',
    body: 'Write and lay out landing pages in the studio editor, with a live preview.',
  },
  {
    title: 'Sections',
    body: 'Reuse saved sections and page types across every site you run.',
  },
  {
    title: 'AI',
    body: 'Draft pages, rewrite copy and edit sections with AI that knows your content.',
  },
  {
    title: 'Assets',
    body: 'Keep images and files in one library and publish them with the page.',
  },
];

type Status = { online: boolean; user: { email?: string | null } | null };

/** The same database check as /health, plus who is signed in (if anyone). */
async function getStatus(): Promise<Status> {
  try {
    const payload = await getPayload({ config });
    const [{ user }] = await Promise.all([
      payload.auth({ headers: await headers() }),
      payload.count({ collection: 'users', overrideAccess: true }),
    ]);
    return { online: true, user };
  } catch {
    return { online: false, user: null };
  }
}

export default async function HomePage() {
  const { online, user } = await getStatus();

  return (
    <div className="landing">
      <header className="landing__header">
        <Link className="landing__brand" href="/" aria-label="Adstia CMS home">
          <span className="landing__mark" aria-hidden>
            A
          </span>
          <span className="landing__name">studio</span>
          <span className="landing__suffix">Adstia CMS</span>
        </Link>
        <span className={`landing__status ${online ? 'is-online' : 'is-down'}`} role="status">
          <span className="landing__dot" aria-hidden />
          {online ? 'Online' : 'Database unavailable'}
        </span>
      </header>

      <main className="landing__main">
        <section className="landing__hero">
          <p className="landing__eyebrow">Adstia content platform</p>
          <h1 className="landing__title">Build and publish landing pages from one place.</h1>
          <p className="landing__lead">
            Write pages in the studio, reuse sections across sites, and publish straight to the live
            websites.
          </p>

          <div className="landing__actions">
            {user ? (
              <>
                <Link className="landing__btn landing__btn--primary" href="/admin/studio">
                  Open studio <span aria-hidden>→</span>
                </Link>
                <Link className="landing__btn landing__btn--secondary" href="/admin">
                  Go to dashboard
                </Link>
              </>
            ) : (
              <Link className="landing__btn landing__btn--primary" href="/admin">
                Sign in <span aria-hidden>→</span>
              </Link>
            )}
          </div>
          {user?.email && (
            <p className="landing__signed-in">
              Signed in as <strong>{user.email}</strong>
            </p>
          )}
        </section>

        <ul className="landing__features">
          {FEATURES.map((feature) => (
            <li key={feature.title} className="landing__feature">
              <h2>{feature.title}</h2>
              <p>{feature.body}</p>
            </li>
          ))}
        </ul>
      </main>

      <footer className="landing__footer">© {new Date().getFullYear()} Adstia</footer>
    </div>
  );
}
