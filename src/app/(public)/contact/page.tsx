import type { Metadata } from 'next';
import { LuMapPin, LuMail, LuPhone, LuClock } from 'react-icons/lu';
import { CONTACT_CONTENT } from '@/lib/legacy-content/site';
import { TrackPageVisit } from '@/components/public/track-visit';
import ExecutivePageHeader from '@/components/public/ExecutivePageHeader';
import { defaultHeaderArtwork } from '@/lib/server/asset-presence';
import { ContactForm } from '@/components/public/contact-form';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Contact',
  description: 'Contact the Office of the Governor of Kano State / the AKY Archive.',
  alternates: { canonical: '/contact' },
};

const CARD_ICONS = [LuMapPin, LuMail, LuPhone, LuClock];

export default function ContactPage() {
  return (
    <div>
      <TrackPageVisit slug={CONTACT_CONTENT.visitSlug} />

      <ExecutivePageHeader
        eyebrow="Citizen Engagement"
        title={CONTACT_CONTENT.pageTitle}
        description={CONTACT_CONTENT.formIntro}
        breadcrumbs={[{ label: 'Home', href: '/' }, { label: CONTACT_CONTENT.pageTitle }]}
        backgroundImage={defaultHeaderArtwork()}
      />

      <div className="shell py-10 sm:py-16">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {CONTACT_CONTENT.cards.map((c, i) => {
            const Icon = CARD_ICONS[i % CARD_ICONS.length];
            return (
              <div key={c.title} className="rounded-2xl border border-line bg-surface p-6">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-tint text-brand">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </div>
                <h2 className="mt-4 font-serif text-lg font-semibold text-ink">{c.title}</h2>
                <p className="mt-1.5 text-sm text-muted break-words">{c.text}</p>
              </div>
            );
          })}
        </div>

        <div className="mt-12 grid grid-cols-1 gap-10 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <div className="rounded-3xl border border-line bg-surface p-6 sm:p-10">
              <h2 className="font-serif text-3xl font-semibold text-ink">{CONTACT_CONTENT.formTitle}</h2>
              <p className="mt-2 text-sm text-muted">
                All messages are recorded in the official Citizen Desk inbox for review. Please provide a valid email address for correspondence.
              </p>
              <div className="mt-8">
                <ContactForm />
              </div>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="overflow-hidden rounded-3xl border border-line bg-surface">
              <iframe
                src={CONTACT_CONTENT.mapEmbedUrl}
                title="Government House Kano location map"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                className="h-[460px] w-full border-0"
                allowFullScreen
              />
              <div className="border-t border-line p-6">
                <p className="font-mono text-xs uppercase tracking-wider text-brand">Official Address</p>
                <p className="mt-2 font-serif text-xl font-semibold text-ink">Government House, Kano</p>
                <p className="mt-1 text-sm text-muted">{CONTACT_CONTENT.cards[0].text}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
