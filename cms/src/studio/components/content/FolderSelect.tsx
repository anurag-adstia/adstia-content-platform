'use client';

import { FORM_INPUT } from '@/studio/components/shell/Modal';

export interface FolderOption {
  id: number;
  name: string;
  path: string;
}

/** Picks a folder of the site by its path; "Top level" is no folder. */
export function FolderSelect({
  folders,
  value,
  onChange,
  exclude = [],
}: {
  folders: FolderOption[];
  value: number | null;
  onChange: (value: number | null) => void;
  /** Folders that cannot be chosen (a folder and what is inside it, when moving it). */
  exclude?: string[];
}) {
  const excluded = (path: string) =>
    exclude.some((own) => path === own || path.startsWith(`${own}/`));
  return (
    <select
      className={FORM_INPUT}
      value={value ?? ''}
      onChange={(event) => onChange(event.target.value ? Number(event.target.value) : null)}
    >
      <option value="">Top level</option>
      {folders.map((folder) => (
        <option key={folder.id} value={folder.id} disabled={excluded(folder.path)}>
          {folder.path} — {folder.name}
        </option>
      ))}
    </select>
  );
}
