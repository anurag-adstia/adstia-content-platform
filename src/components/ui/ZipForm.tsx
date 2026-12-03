"use client";

import { useRouter } from "next/navigation";

// Map productType → quiz redirect URL
const QUIZ_URLS: Record<string, string> = {
  car: "/quiz/car-insurance-quiz",
  auto: "/quiz/car-insurance-quiz",
  home: "/quiz/home-insurance-quiz",
  life: "/quiz/life-insurance-quiz",
  pet: "/quiz/pet-insurance-quiz",
  health: "/quiz/health-insurance-quiz",
  medicare: "/quiz/medicare-quiz",
  renters: "/quiz/renter-insurance-quiz",
};

type ZipFormProps = {
  label?: string;
  text?: string;
  querystring?: boolean;
  productType?: string;
  redirectTo?: string;
};

export default function ZipForm({ text, label, querystring, productType, redirectTo }: ZipFormProps) {
  const router = useRouter();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const formData = new FormData(e.target as HTMLFormElement);
    const zipCode = formData.get("zipCode");

    if (!zipCode) return;

    // Carry forward existing page query params (UTMs etc.) when enabled
    const params = new URLSearchParams(window.location.search);
    params.set("zipcode", zipCode as string);

    // Use explicit redirectTo first, then resolve from productType, then fall back to homepage
    const resolvedRedirect = redirectTo
      ?? (productType ? QUIZ_URLS[productType.toLowerCase()] : undefined);

    if (resolvedRedirect) {
      router.push(`${resolvedRedirect}?${params.toString()}`);
      return;
    }

    params.set("type", productType?.toLowerCase() ?? "auto");
    router.push(`/?${params.toString()}`);
  };

  return (
    <form className="zipcodeForm justify-center" onSubmit={handleSubmit}>
      <fieldset className="md:bg-neutrals-50 relative mx-0 flex flex-col border-0 px-0 md:flex-row">
        <label
          htmlFor="zipCode"
          className="relative flex transform-none items-center decoration-0 outline-0"
        >
          <input
            type="text"
            name="zipCode"
            id="zipCode"
            placeholder=" "
            inputMode="numeric"
            className="relative block w-full rounded-md border-0 bg-neutral-50 px-4 py-3 text-black outline-0 md:bg-transparent"
          />
          <span className="zipLabel pointer-events-none absolute cursor-text px-4">
            {label || "Enter your ZIP code"}
          </span>
        </label>
        <button
          type="submit"
          className="bg-secondary-300 text-neutrals-50 rounded-md px-6 py-3 font-semibold"
          data-cta="get-quote"
        >
          {text || "Check"}
        </button>
      </fieldset>
    </form>
  );
}
