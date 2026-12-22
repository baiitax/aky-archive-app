import Link from 'next/link';
import type { Metadata } from 'next';
import { JsonLd } from '@/components/seo/JsonLd';
import { breadcrumbSchema } from '@/lib/seo/structured-data';
import { buildPageMetadata } from '@/lib/seo/metadata';
import { getRoutineEvents } from '@/lib/data/public';
import { EmptyArchiveState } from '@/components/ui/display';
import { TrackPageVisit } from '@/components/public/track-visit';
import ExecutivePageHeader from '@/components/public/ExecutivePageHeader';
import { defaultHeaderArtwork } from '@/lib/server/asset-presence';
import { RoutineCalendar } from '@/components/public/routine-calendar';
import { todayIsoUtc } from '@/lib/text';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = buildPageMetadata({
  title: "Governor's Official Routine & Schedule",
  description: 'Published official schedule and engagements of Governor Abba Kabir Yusuf, organized in an accessible calendar archive maintained by AKY Archive.',
  path: '/governors-routine',
});

function firstStr(v: string | string[] | undefined): string {
  return Array.isArray(v) ? v[0] ?? '' : v ?? '';
}

export default async function GovernorsRoutinePage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const rawDate = firstStr(sp.date);
  const validDate = /^\d{4}-\d{2}-\d{2}$/.test(rawDate) ? rawDate : todayIsoUtc();

  const events = await getRoutineEvents();
  const items = events.map((e) => ({
    id: e.id,
    slug: e.slug,
    routine_date: e.routine_date,
    title: e.title,
    description: e.description,
    start_time: e.start_time,
    end_time: e.end_time,
    location: e.location,
  }));

  return (
    <>
      <TrackPageVisit slug="governors-routine" />
      <JsonLd data={breadcrumbSchema([{ name: 'Home', path: '/' }, { name: "Governor's Routine", path: '/governors-routine' }])} />

      <ExecutivePageHeader
        eyebrow="Official Schedule"
        title="Governor’s Daily Routine"
        description="Published official engagements and public schedule of the Governor. View by month, week, or agenda, and download verified calendar entries."
        breadcrumbs={[{ label: 'Home', href: '/' }, { label: 'Governor’s Daily Routine' }]}
        count={items.length}
        countLabel={items.length === 1 ? 'scheduled engagement' : 'scheduled engagements'}
        backgroundImage={defaultHeaderArtwork()}
      />

      <div className="shell pb-12 sm:pb-16">

      <div className="mt-10">
        {items.length === 0 ? (
          <div className="space-y-6">
            <EmptyArchiveState
              title="The schedule calendar is open"
              description="0 engagements are currently published in the Governor’s Routine table. Use the calendar below to explore dates; published engagements will appear automatically as they are added."
              action={<Link href="/meet-the-governor" className="btn-secondary">Meet the Governor</Link>}
            />
          </div>
        ) : null}
        <div className={items.length === 0 ? 'mt-8' : ''}>
          <RoutineCalendar events={items} initialDate={validDate} />
        </div>
      </div>
    </div>
      </>
  );
}
