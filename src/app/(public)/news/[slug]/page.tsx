import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { LuChevronRight, LuEye, LuHeart, LuArrowLeft, LuHistory } from 'react-icons/lu';
import { getNewsDetailData, getAllPublishedNews } from '@/lib/data/public';
import { formatLongDate, formatShortDate, plainTextSnippet } from '@/lib/text';
import { Eyebrow } from '@/components/ui/display';
import { SafeRichHtml } from '@/components/public/safe-rich-html';
import { JsonLd } from '@/components/seo/JsonLd';
import { buildPageMetadata, isSocialSafeJpegOrPng, notFoundSeoMetadata, toPlainMetaDescription, toPlainText } from '@/lib/seo/metadata';
import { breadcrumbSchema, newsArticleSchema } from '@/lib/seo/structured-data';
import { SITE_PUBLISHER_ORG_NAME } from '@/lib/seo/site-config';
import { ReadingRoomFrame } from '@/components/public/reading-room';
import { CommentsSection } from '@/components/public/comments-section';
import { ViewIncrement } from '@/components/public/view-increment';
import { TrackPageVisit } from '@/components/public/track-visit';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const data = await getNewsDetailData(slug);
  if (!data?.article) return notFoundSeoMetadata();
  const a = data.article;
  const desc =
    toPlainMetaDescription(a.excerpt || a.content || a.title, 158) ||
    'Official news dispatch from the Government of Kano State in the AKY Archive.';
  const publishedTime = a.published_at || a.created_at;
  return buildPageMetadata({
    title: a.title,
    description: desc,
    path: `/news/${a.slug}`,
    ogType: 'article',
    publishedTime,
    modifiedTime: a.updated_at || publishedTime,
    authors: [toPlainText(a.author_name) || SITE_PUBLISHER_ORG_NAME],
    coverImages: data.image
      ? [{ url: data.image.url, width: data.image.width, height: data.image.height, alt: a.title }]
      : undefined,
  });
}

export default async function NewsDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const data = await getNewsDetailData(slug);
  if (!data || !data.article) notFound();

  const { article, image, comments, sidebarMilestones } = data;
  const allNews = await getAllPublishedNews();
  const relatedNews = allNews.filter((n) => n.id !== article.id).slice(0, 4);

  const dateIso = article.published_at || article.created_at;
  const newsCanonicalPath = `/news/${article.slug}`;
  const newsLdImages = image && isSocialSafeJpegOrPng(image.url) ? [image.url] : [];
  const breadcrumbData = breadcrumbSchema([
    { name: 'Home', path: '/' },
    { name: 'News', path: '/news' },
    { name: toPlainText(article.title), path: newsCanonicalPath },
  ]);
  const articleLd = newsArticleSchema({
    headline: toPlainText(article.title),
    description: toPlainMetaDescription(article.excerpt || article.content || article.title, 220),
    canonicalPath: newsCanonicalPath,
    publishedTime: article.published_at || article.created_at || dateIso,
    modifiedTime: article.updated_at || dateIso,
    authorName: toPlainText(article.author_name) || SITE_PUBLISHER_ORG_NAME,
    category: article.category,
    imageUrls: newsLdImages,
  });

  return (
    <div>
      <JsonLd data={breadcrumbData} />
      <JsonLd data={articleLd} />
      <TrackPageVisit slug={`news-${article.slug}`} />
      <ViewIncrement table="news_articles" itemId={article.id} />

      <div className="shell pt-8 pb-20 sm:pt-12">
        <nav className="flex flex-wrap items-center gap-1.5 text-xs text-muted no-print" aria-label="Breadcrumb">
          <Link href="/" className="hover:text-brand">Home</Link>
          <LuChevronRight className="h-3 w-3" />
          <Link href="/news" className="hover:text-brand">News</Link>
          <LuChevronRight className="h-3 w-3" />
          <span className="max-w-[240px] truncate font-medium text-ink sm:max-w-md">{article.title}</span>
        </nav>

        <div className="mt-8 max-w-4xl">
          <Eyebrow>{article.category?.trim() ? article.category.trim() : 'Official News'}</Eyebrow>
          <h1 className="mt-4 font-serif text-3xl font-medium leading-[1.1] tracking-tight text-ink sm:text-5xl break-words [overflow-wrap:anywhere]">
            {article.title}
          </h1>
          <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-muted">
            <time dateTime={dateIso} className="font-mono font-semibold text-ink tabular">
              {formatLongDate(dateIso)}
            </time>
            <span className="inline-flex items-center gap-1.5">
              <LuEye className="h-4 w-4" aria-hidden="true" /> {article.views} views
            </span>
            <span className="inline-flex items-center gap-1.5">
              <LuHeart className="h-4 w-4" aria-hidden="true" /> {article.likes} likes
            </span>
          </div>
        </div>

        <div className="mt-10 grid grid-cols-1 items-start gap-12 lg:grid-cols-12">
          <article className="min-w-0 lg:col-span-8">
            {image ? (
              <figure className="mb-10 overflow-hidden rounded-2xl border border-line bg-surface-muted">
                <img src={image.url} alt={article.title} width={image.width} height={image.height} className="w-full bg-surface-muted object-contain" />
              </figure>
            ) : null}

            <ReadingRoomFrame
              title={article.title}
              dateIso={dateIso}
              category={article.category?.trim() || 'News'}
              plainText={plainTextSnippet(article.content, 300000)}
            >
              <SafeRichHtml html={article.content ?? ''} className="editorial-body" />
            </ReadingRoomFrame>

            <div className="mt-16">
              <CommentsSection articleId={article.id} initialComments={comments} />
            </div>
          </article>

          <aside className="space-y-8 lg:col-span-4 lg:sticky lg:top-24 no-print">
            <div className="rounded-2xl border border-line bg-surface p-6">
              <h2 className="font-serif text-xl font-semibold text-ink">More News</h2>
              {relatedNews.length > 0 ? (
                <ul className="mt-4 space-y-4">
                  {relatedNews.map((r) => (
                    <li key={r.id} className="border-b border-line pb-4 last:border-0 last:pb-0">
                      <Link href={`/news/${r.slug}`} className="group block">
                        <span className="font-mono text-[10px] uppercase tracking-wider text-muted tabular">
                          {formatShortDate(r.published_at || r.created_at)}
                        </span>
                        <p className="mt-1 font-serif text-base font-medium leading-snug text-ink group-hover:text-brand line-clamp-3">{r.title}</p>
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-3 text-sm text-muted">More published stories will appear here as they are archived.</p>
              )}
            </div>

            {sidebarMilestones.length > 0 ? (
              <div className="rounded-2xl border border-line bg-surface p-6">
                <div className="flex items-center gap-2">
                  <LuHistory className="h-4 w-4 text-brand" />
                  <h2 className="font-serif text-lg font-semibold text-ink">Project Milestones</h2>
                </div>
                <ul className="mt-3 space-y-3 text-xs text-muted">
                  {sidebarMilestones.map((m, i) => (
                    <li key={`${m.projectSlug}-${i}`}>
                      <Link href={`/projects/${m.projectSlug}`} className="hover:text-brand">
                        {m.milestoneTitle}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}

            <Link href="/news" className="btn-secondary w-full">
              <LuArrowLeft className="h-4 w-4" /> Back to News
            </Link>
          </aside>
        </div>
      </div>
    </div>
  );
}
