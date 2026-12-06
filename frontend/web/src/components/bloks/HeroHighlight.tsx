import { proxyImage } from '@/utils/proxyImage';
import Image from 'next/image';

export type HeroHighlightProps = {
  text?: string | null;
  /** Unproxied icon URL. */
  iconUrl?: string | null;
  iconAlt?: string | null;
};

export function HeroHighlightView({
  text,
  iconUrl,
  iconAlt,
  textClass,
}: HeroHighlightProps & { textClass?: string }) {
  return (
    <div className="feature flex items-center gap-1">
      {iconUrl && (
        <Image
          src={proxyImage(iconUrl)}
          alt={iconAlt || ''}
          width={24}
          height={24}
          className="h-auto max-w-[32px]"
        />
      )}
      <span className={textClass || 'text-neutrals-50'}>{text}</span>
    </div>
  );
}
