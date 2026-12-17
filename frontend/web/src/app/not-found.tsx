import Link from 'next/link';

export default function NotFound() {
  return (
    <main id="main-content" className="container mx-auto max-w-3xl px-4 py-[140px] text-center">
      <h1 className="headingLG mb-4">Page not found</h1>
      <p className="paragraphMD text-neutrals-500 mb-8">
        The page you are looking for does not exist or has moved.
      </p>
      <Link href="/" className="bg-secondary-400 rounded-full px-8 py-3.5 font-bold text-white">
        Back to the homepage
      </Link>
    </main>
  );
}
