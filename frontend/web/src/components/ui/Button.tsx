'use client';

import Link from 'next/link';
import clsx from 'clsx';
import type { buttonWidth, buttonVariant } from '@/types/select';

type ButtonProps = {
  text?: string;
  href?: string;
  width?: buttonWidth;
  widths?: buttonWidth;
  variant?: buttonVariant;
  className?: string;
  children?: React.ReactNode;
  productType?: string;
};

export default function Button({
  text,
  href,
  width = 'auto',
  widths: widthsProp,
  variant = 'primary',
  className,
  children,
}: ButtonProps) {
  const baseClasses =
    'inline-flex items-center justify-center font-semibold transition cursor-pointer';

  const variants = {
    primary: 'bg-secondary-300 text-neutrals-50',
    secondary: 'bg-neutrals-50 text-primary-blue-dark',
  };

  const widths = {
    auto: 'w-auto px-6 py-3 rounded-full',
    full: 'w-full py-2 rounded-full',
    cta: 'w-[320px] p-4 rounded-4xl',
  };

  const classes = clsx(baseClasses, variants[variant], widths[widthsProp || width], className);

  return (
    <Link href={href || '/'} className={classes} data-cta="get-quote">
      {children || text}
    </Link>
  );
}
