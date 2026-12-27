import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';

export default function NotFound() {
  return (
    <main className="min-h-screen bg-background text-foreground flex items-center justify-center px-6 py-24 text-center">
      <div className="max-w-md space-y-5 rounded-3xl border border-white/10 bg-[#141417] p-8 shadow-2xl">
        <span className="eyebrow text-bronze text-xs">404 • PAGE NOT FOUND</span>
        <h1 className="display text-6xl text-foreground">Lost in style.</h1>
        <p className="font-sans text-sm text-muted-foreground leading-relaxed">
          The page you are looking for does not exist or has moved. Explore Fresh Salon services, gallery, or book an appointment from home.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <Link href="/" className="ios-btn-dark-pill !py-2.5 !px-5 text-xs font-semibold hover:border-bronze">
            <ArrowLeft className="h-3.5 w-3.5 text-bronze" />
            <span>Back to Home</span>
          </Link>
          <Link href="/services" className="btn-line !py-2.5 !px-5 text-xs">
            Services &amp; Pricing
          </Link>
        </div>
      </div>
    </main>
  );
}
