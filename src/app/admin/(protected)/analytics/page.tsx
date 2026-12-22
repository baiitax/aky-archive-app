import type { Metadata } from 'next';
import Link from 'next/link';
import { LuChartBar, LuFolderKanban, LuNewspaper, LuLandmark, LuMegaphone, LuMapPin, LuArrowRight } from 'react-icons/lu';
import { requireAdminPage } from '@/lib/admin/server-helpers';
import { ANALYTICS_CARDS } from '@/lib/admin-constants';
import { PageHeaderBar } from '@/components/admin/power-table';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = { title: 'Analytics Dashboard' };

const CARD_ICONS: Record<string, typeof LuChartBar> = {
  'page-visits': LuChartBar,
  projects: LuFolderKanban,
  news: LuNewspaper,
  'council-meetings': LuLandmark,
  'press-releases': LuMegaphone,
  'governor-visitations': LuMapPin,
};

export default async function AnalyticsIndexPage() {
  await requireAdminPage();
  return (
    <div className="space-y-4">
      <PageHeaderBar
        eyebrow="Measurement & Reach"
        title="Analytics"
        description="Detailed reports drawn from logged page visits and live record counts across the archive. Select a report to inspect trends and tables."
      />
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {ANALYTICS_CARDS.map((c) => {
          const Icon = CARD_ICONS[c.id] || LuChartBar;
          const title = c.id === 'page-visits' ? 'Page visits logged' : c.title;
          return (
            <Link
              key={c.id}
              href={`/admin/analytics/${c.id}`}
              className="group flex flex-col rounded-2xl border border-[var(--wb-line)] bg-[var(--wb-surface)] p-5 transition-colors hover:border-[#0B4D32]/45"
            >
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E8F3EE] text-[#0B4D32] dark:bg-emerald-500/15 dark:text-emerald-300">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <h2 className="font-serif text-lg font-semibold text-[var(--wb-ink)] group-hover:text-[#0B4D32] dark:group-hover:text-emerald-200">{title}</h2>
              </div>
              <p className="mt-3 flex-1 text-xs leading-relaxed text-[var(--wb-muted)] sm:text-sm">{c.description}</p>
              <span className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-[#0B4D32] dark:text-emerald-300">
                Open report <LuArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
              </span>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
