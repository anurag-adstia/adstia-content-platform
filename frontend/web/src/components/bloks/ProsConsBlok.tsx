import { ProIcon, ConIcon } from '@/icons';

export type ProsConsItem = { key: string; item: string };

function renderListItem(entry: ProsConsItem, type: 'pros' | 'cons' = 'pros') {
  const isCons = type === 'cons';

  return (
    <li key={entry.key} className="flex items-start gap-3">
      {isCons ? <ConIcon /> : <ProIcon />}

      {/* Text */}
      <span className="text-sm leading-relaxed">{entry.item}</span>
    </li>
  );
}

/** Pros and cons.  */
export function ProsConsView({
  prosTitle,
  consTitle,
  pros,
  cons,
  editable = {},
}: {
  prosTitle?: string | null;
  consTitle?: string | null;
  pros?: ProsConsItem[];
  cons?: ProsConsItem[];
  editable?: Record<string, string>;
}) {
  return (
    <div
      {...editable}
      className="prosConsWrapper bg-neutrals-50 border-neutrals-200 grid rounded-[14px] border md:grid-cols-2"
    >
      <div className="pros bg-secondary-50 p-[24px]">
        <h4 className="headingSM mb-4">{prosTitle}</h4>
        <ul className="pl-0">{pros?.map((item) => renderListItem(item, 'pros'))}</ul>
      </div>

      <div className="cons p-[24px]">
        <h4 className="headingSM mb-4">{consTitle}</h4>
        <ul className="pl-0">{cons?.map((item) => renderListItem(item, 'cons'))}</ul>
      </div>
    </div>
  );
}
