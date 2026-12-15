'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useId, useRef, useState } from 'react';

import { holdsZipAnchor, ZIP_ANCHOR } from './zipAnchor';

// Map productType → quiz redirect URL
const QUIZ_URLS: Record<string, string> = {
  car: '/quiz/car-insurance-quiz',
  auto: '/quiz/car-insurance-quiz',
  home: '/quiz/home-insurance-quiz',
  life: '/quiz/life-insurance-quiz',
  pet: '/quiz/pet-insurance-quiz',
  health: '/quiz/health-insurance-quiz',
  medicare: '/quiz/medicare-quiz',
  renters: '/quiz/renter-insurance-quiz',
};

type ZipFormProps = {
  label?: string;
  text?: string;
  querystring?: boolean;
  productType?: string;
  redirectTo?: string;
  /**
   * The page's main ZIP form (the hero's): its field has the id "#zipCode" links jump to from
   * the server render. Other forms get their own id, and take "zipCode" only on a page whose
   * first ZIP form they are (zipAnchor.ts), so no two fields share it.
   */
  primary?: boolean;
};

export default function ZipForm({
  text,
  label,
  productType,
  redirectTo,
  primary = false,
}: ZipFormProps) {
  const router = useRouter();
  const ownId = useId();
  const formRef = useRef<HTMLFormElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [anchored, setAnchored] = useState(primary);
  const fieldId = anchored ? ZIP_ANCHOR : ownId;

  // eslint-disable-next-line react-hooks/exhaustive-deps -- runs after every render, see below
  useEffect(() => {
    const holds = holdsZipAnchor(document, inputRef.current, formRef.current, anchored);
    if (holds === anchored) return;
    setAnchored(holds);
    // Opened at /page#zipCode with no hero form: the jump the browser could not make.
    if (holds && window.location.hash === `#${ZIP_ANCHOR}`)
      requestAnimationFrame(() => inputRef.current?.scrollIntoView());
    // After every render, not only when `anchored` changes: a studio refresh can add or remove
    // forms around this one. Cheap (one lookup), and it settles: no change, no new render.
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const formData = new FormData(e.target as HTMLFormElement);
    const zipCode = formData.get('zipCode');

    if (!zipCode) return;

    // Carry forward existing page query params (UTMs etc.) when enabled
    const params = new URLSearchParams(window.location.search);
    params.set('zipcode', zipCode as string);

    // Use explicit redirectTo first, then resolve from productType, then fall back to homepage
    const resolvedRedirect =
      redirectTo ?? (productType ? QUIZ_URLS[productType.toLowerCase()] : undefined);

    if (resolvedRedirect) {
      router.push(`${resolvedRedirect}?${params.toString()}`);
      return;
    }

    params.set('type', productType?.toLowerCase() ?? 'auto');
    router.push(`/?${params.toString()}`);
  };

  return (
    <form ref={formRef} className="zipcodeForm justify-center" onSubmit={handleSubmit}>
      <fieldset className="md:bg-neutrals-50 relative mx-0 flex flex-col border-0 px-0 md:flex-row">
        <label
          htmlFor={fieldId}
          className="relative flex transform-none items-center decoration-0 outline-0"
        >
          <input
            type="text"
            ref={inputRef}
            name="zipCode"
            id={fieldId}
            placeholder=" "
            inputMode="numeric"
            className="relative block w-full rounded-md border-0 bg-neutral-50 px-4 py-3 text-black outline-0 md:bg-transparent"
          />
          <span className="zipLabel pointer-events-none absolute cursor-text px-4">
            {label || 'Enter your ZIP code'}
          </span>
        </label>
        <button
          type="submit"
          className="bg-secondary-300 text-neutrals-50 rounded-md px-6 py-3 font-semibold"
          data-cta="get-quote"
        >
          {text || 'Check'}
        </button>
      </fieldset>
    </form>
  );
}
