'use client';

import type { ContentAction } from '@adstia/sdk';
import { useState } from 'react';

import { FormField, Modal } from '@/studio/components/shell/Modal';

import { FolderSelect, type FolderOption } from './FolderSelect';
import { button } from '@/studio/components/ui';

const TITLES: Record<ContentAction, string> = {
  publish: 'Publish',
  unpublish: 'Unpublish',
  move: 'Move',
  delete: 'Delete',
};

const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? '' : 's'}`;

/** Confirms a bulk action with what it will touch; Move also asks where to. */
export function BulkDialog({
  action,
  pages,
  folders: folderCount,
  folderOptions,
  movingFolders,
  onConfirm,
  onClose,
}: {
  action: ContentAction;
  pages: number;
  folders: number;
  folderOptions: FolderOption[];
  /** Paths of the folders being moved: they cannot go inside themselves. */
  movingFolders: string[];
  onConfirm: (folder: number | null) => Promise<void>;
  onClose: () => void;
}) {
  const [target, setTarget] = useState<number | null>(null);
  const [pending, setPending] = useState(false);
  const what = [pages && plural(pages, 'page'), folderCount && plural(folderCount, 'folder')]
    .filter(Boolean)
    .join(' and ');

  const explanation: Record<ContentAction, string> = {
    publish: 'Their latest changes go live on the site.',
    unpublish: 'They are taken off the site. Their content is kept as a draft.',
    move: 'Published pages without unpublished changes move at once, with a redirect from the old address. Drafts move when they are published.',
    delete: 'This cannot be undone. Folders must be empty.',
  };

  return (
    <Modal
      title={`${TITLES[action]} ${what}?`}
      onClose={onClose}
      onSubmit={async () => {
        setPending(true);
        await onConfirm(target);
      }}
      actions={
        <button
          type="submit"
          disabled={pending}
          className={
            action === 'delete' ? button({ variant: 'danger' }) : button({ variant: 'primary' })
          }
        >
          {pending ? 'Working…' : TITLES[action]}
        </button>
      }
    >
      <p className="text-sm text-fg-muted">{explanation[action]}</p>
      {(action === 'publish' || action === 'unpublish') && folderCount > 0 && (
        <p className="text-sm text-warning-text">
          Folders are not published; they will be skipped.
        </p>
      )}
      {action === 'move' && (
        <FormField label="To">
          <FolderSelect
            folders={folderOptions}
            value={target}
            onChange={setTarget}
            exclude={movingFolders}
          />
        </FormField>
      )}
    </Modal>
  );
}
