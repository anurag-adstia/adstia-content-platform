'use client';

import { StudioLink as Link } from '@/studio/components/StudioLink';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';

import { toggleFavorite } from '@/studio/actions';
import { Icon } from '@/studio/components/shell/icons';
import {
  Badge,
  button,
  card as cardClass,
  cx,
  EmptyState,
  INPUT_BARE,
  INPUT_GROUP,
  MENU_ITEM,
  MENU_PANEL,
  PAGE,
  PageHeader,
} from '@/studio/components/ui';
import {
  arrangeSites,
  ROLE_LABELS,
  membersLabel,
  timeAgo,
  type SiteCard,
  type SiteSort,
} from '@/studio/lib/sites';

import { AddSiteDialog } from './AddSiteDialog';

const SORTS: Record<SiteSort, string> = { updated: 'Last updated', name: 'Name' };

/** Search, sort and the site cards; favourites first. */
export function SitesView({
  cards: initialCards,
  canAdd,
  now,
}: {
  cards: SiteCard[];
  canAdd: boolean;
  /** The server's clock, so "3 days ago" is the same on the server and in the browser. */
  now: number;
}) {
  const [cards, setCards] = useState(initialCards);
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState<SiteSort>('updated');
  const [open, setOpen] = useState(true);
  const [adding, setAdding] = useState(false);
  const shown = arrangeSites(cards, search, sort);

  const star = async (card: SiteCard) => {
    // Show the star at once; put it back if the CMS refuses.
    const flip = (favorite: boolean) =>
      setCards((current) =>
        current.map((item) => (item.id === card.id ? { ...item, favorite } : item)),
      );
    flip(!card.favorite);
    const result = await toggleFavorite('sites', card.id).catch(() => ({ ok: false }) as const);
    if (!result.ok) flip(card.favorite);
  };

  return (
    <main className={PAGE}>
      <PageHeader
        title="Sites"
        description="The websites you work on. Open one to edit its pages, assets and settings."
        actions={
          canAdd && (
            <button
              type="button"
              onClick={() => setAdding(true)}
              className={button({ variant: 'primary' })}
            >
              <Icon name="plus" width={16} height={16} /> Add site
            </button>
          )
        }
      />

      <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-center">
        <label className={cx(INPUT_GROUP, 'sm:max-w-md')}>
          <Icon name="search" width={16} height={16} className="shrink-0 text-fg-subtle" />
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search sites…"
            aria-label="Search sites"
            className={INPUT_BARE}
          />
        </label>
        <label className="flex items-center gap-2 text-sm text-fg-subtle sm:ml-auto">
          Sort by
          <select
            value={sort}
            onChange={(event) => setSort(event.target.value as SiteSort)}
            className="h-9 cursor-pointer rounded-md border border-line-strong bg-surface pr-8 pl-3 text-sm font-medium text-fg shadow-xs outline-none hover:border-slate-400 focus:border-brand focus:ring-4 focus:ring-[var(--ds-focus-ring)]"
          >
            {Object.entries(SORTS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
      </div>

      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        aria-expanded={open}
        className="mb-4 flex items-center gap-1.5 rounded-md text-sm font-semibold text-fg hover:text-ink"
      >
        <Icon name={open ? 'chevronDown' : 'chevronRight'} width={16} height={16} />
        My sites <span className="font-normal text-fg-subtle">{shown.length}</span>
      </button>

      {open &&
        (shown.length === 0 ? (
          <EmptyState
            title={cards.length === 0 ? 'No sites yet' : 'No site matches your search'}
            description={
              cards.length === 0
                ? 'Ask a super-admin to add you to a site.'
                : 'Try another name or domain.'
            }
          />
        ) : (
          <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {shown.map((card) => (
              <li key={card.id}>
                <SiteCardView card={card} now={now} onStar={() => void star(card)} />
              </li>
            ))}
          </ul>
        ))}

      {adding && <AddSiteDialog onClose={() => setAdding(false)} />}
    </main>
  );
}

function SiteCardView({ card, now, onStar }: { card: SiteCard; now: number; onStar: () => void }) {
  return (
    <article
      className={cx(
        cardClass({ interactive: true, padded: false }),
        'relative flex h-full min-h-48 flex-col p-5',
        !card.active && 'border-danger-line',
      )}
    >
      <div className="flex items-start gap-3">
        <span
          aria-hidden
          className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-base font-semibold text-brand-text"
        >
          {card.name.trim().charAt(0).toUpperCase()}
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-md leading-6 font-semibold text-ink">
            {/* The whole card opens the site; the buttons sit above this link. */}
            <Link
              href={`/admin/studio/sites/${card.slug}`}
              className="outline-none after:absolute after:inset-0 after:rounded-xl"
            >
              {card.name}
            </Link>
          </h2>
          <p className="truncate text-label text-fg-subtle" title={card.domain ?? undefined}>
            {card.domain ?? 'No domain'}
          </p>
        </div>
        <button
          type="button"
          onClick={onStar}
          aria-pressed={card.favorite}
          aria-label={card.favorite ? `Unstar ${card.name}` : `Star ${card.name}`}
          className={cx(
            button({ variant: 'ghost', size: 'sm', icon: true }),
            'relative z-10',
            card.favorite ? 'text-amber-500 hover:text-amber-500' : 'text-fg-placeholder',
          )}
        >
          <Icon name="star" filled width={18} height={18} />
        </button>
        <CardMenu card={card} />
      </div>
      <div className="mt-auto flex flex-wrap items-center gap-2 pt-6">
        <Badge tone="brand">{ROLE_LABELS[card.role]}</Badge>
        <Badge tone={card.active ? 'success' : 'danger'} dot>
          {card.active ? 'Active' : 'Inactive'}
        </Badge>
      </div>
      <p className="mt-3 border-t border-line pt-3 text-label text-fg-subtle">
        Updated {timeAgo(card.updatedAt, now)}
        {card.members !== undefined && <> · {membersLabel(card.members)}</>}
      </p>
    </article>
  );
}

function CardMenu({ card }: { card: SiteCard }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (event: MouseEvent | KeyboardEvent) => {
      if (
        event instanceof KeyboardEvent
          ? event.key === 'Escape'
          : !ref.current?.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', close);
    return () => {
      document.removeEventListener('mousedown', close);
      document.removeEventListener('keydown', close);
    };
  }, [open]);
  return (
    <div ref={ref} className="relative z-10">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`More for ${card.name}`}
        onClick={() => setOpen((current) => !current)}
        className={button({ variant: 'ghost', size: 'sm', icon: true })}
      >
        <Icon name="dots" width={18} height={18} />
      </button>
      {open && (
        <div role="menu" className={cx(MENU_PANEL, 'absolute top-9 right-0 w-48')}>
          <button
            type="button"
            role="menuitem"
            onClick={() => router.push(`/admin/studio/sites/${card.slug}`)}
            className={MENU_ITEM}
          >
            <Icon name="dashboard" width={16} height={16} className="text-fg-subtle" />
            Open dashboard
          </button>
          {card.domain && (
            <a
              role="menuitem"
              href={`https://${card.domain}`}
              target="_blank"
              rel="noopener noreferrer"
              className={MENU_ITEM}
            >
              <Icon name="globe" width={16} height={16} className="text-fg-subtle" />
              <span className="flex-1">Visit site</span>
              <Icon name="external" width={14} height={14} className="text-fg-placeholder" />
            </a>
          )}
        </div>
      )}
    </div>
  );
}
