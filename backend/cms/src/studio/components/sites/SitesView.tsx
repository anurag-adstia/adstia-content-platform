'use client';

import { StudioLink as Link } from '@/studio/components/StudioLink';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';

import { toggleFavorite } from '@/studio/actions';
import { Icon } from '@/studio/components/shell/icons';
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
    <main className="mx-auto max-w-6xl px-10 py-12">
      <div className="mb-10 flex items-center justify-between">
        <h1 className="text-3xl font-bold tracking-tight text-[#1b2440]">Sites</h1>
        {canAdd && (
          <button
            type="button"
            onClick={() => setAdding(true)}
            className="flex items-center gap-2 rounded-lg bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-800"
          >
            <Icon name="plus" width={18} height={18} /> Add site
          </button>
        )}
      </div>

      <div className="mb-10 flex items-center rounded-lg border border-slate-200 focus-within:border-teal-600">
        <Icon name="search" className="ml-4 text-slate-500" />
        <input
          type="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search sites…"
          aria-label="Search sites"
          className="min-w-0 flex-1 bg-transparent px-3 py-3.5 text-[15px] outline-none"
        />
        <label className="flex items-center border-l border-slate-200 px-4 text-sm font-medium text-slate-700">
          <span className="sr-only">Sort</span>
          <select
            value={sort}
            onChange={(event) => setSort(event.target.value as SiteSort)}
            className="cursor-pointer bg-transparent py-2 outline-none"
          >
            {Object.entries(SORTS).map(([value, label]) => (
              <option key={value} value={value}>
                Sort by {label}
              </option>
            ))}
          </select>
        </label>
      </div>

      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        aria-expanded={open}
        className="mb-5 flex items-center gap-2 text-[15px] font-medium text-[#1b2440]"
      >
        <Icon name={open ? 'chevronDown' : 'chevronRight'} width={18} height={18} />
        My sites <span className="text-slate-400">· {shown.length}</span>
      </button>

      {open &&
        (shown.length === 0 ? (
          <p className="rounded-lg border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500">
            {cards.length === 0
              ? 'You have no sites yet. Ask a super-admin to add you to one.'
              : 'No site matches your search.'}
          </p>
        ) : (
          <ul className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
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
      className={`relative flex h-56 flex-col rounded-xl border bg-white p-6 transition-shadow hover:shadow-md ${
        card.active ? 'border-slate-200' : 'border-red-400'
      }`}
    >
      <div className="flex items-start gap-2">
        {!card.active && <Icon name="lock" className="mt-0.5 shrink-0 text-red-600" />}
        <h2 className="min-w-0 flex-1 text-lg font-medium text-[#1b2440]">
          {/* The whole card opens the site; the buttons sit above this link. */}
          <Link
            href={`/admin/studio/sites/${card.slug}`}
            className="after:absolute after:inset-0 after:rounded-xl"
          >
            {card.name}
          </Link>
        </h2>
        <button
          type="button"
          onClick={onStar}
          aria-pressed={card.favorite}
          aria-label={card.favorite ? `Unstar ${card.name}` : `Star ${card.name}`}
          className={`relative z-10 rounded p-1 ${card.favorite ? 'text-amber-500' : 'text-slate-400 hover:text-slate-600'}`}
        >
          <Icon name="star" filled />
        </button>
        <CardMenu card={card} />
      </div>
      <div className="mt-auto">
        <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-800">
          {ROLE_LABELS[card.role]}
        </span>
      </div>
      <div className="mt-4 text-sm text-slate-500">
        <p>
          Updated {timeAgo(card.updatedAt, now)}
          {card.members !== undefined && <> · {membersLabel(card.members)}</>}
        </p>
        <p className="truncate" title={card.domain ?? undefined}>
          {card.domain ?? 'No domain'} ·{' '}
          <span className={card.active ? '' : 'font-medium text-red-700'}>
            {card.active ? 'Active' : 'Inactive'}
          </span>
        </p>
      </div>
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
        className="rounded p-1 text-slate-500 hover:bg-slate-100"
      >
        <Icon name="dots" />
      </button>
      {open && (
        <div
          role="menu"
          className="absolute top-8 right-0 w-48 rounded-lg border border-slate-200 bg-white py-1 shadow-lg"
        >
          <button
            type="button"
            role="menuitem"
            onClick={() => router.push(`/admin/studio/sites/${card.slug}`)}
            className="block w-full px-4 py-2 text-left text-sm hover:bg-slate-50"
          >
            Open dashboard
          </button>
          {card.domain && (
            <a
              role="menuitem"
              href={`https://${card.domain}`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-between px-4 py-2 text-sm hover:bg-slate-50"
            >
              Visit site <Icon name="external" width={16} height={16} />
            </a>
          )}
        </div>
      )}
    </div>
  );
}
