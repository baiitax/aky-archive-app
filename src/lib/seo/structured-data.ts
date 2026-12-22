import {
  BRAND_LOGO_HEIGHT,
  BRAND_LOGO_PATH,
  BRAND_LOGO_WIDTH,
  DEFAULT_OG_IMAGE,
  SITE_NAME,
  SITE_META_DESCRIPTION,
  SITE_PUBLISHER_ORG_NAME,
  SITE_URL,
  absoluteSiteUrl,
} from './site-config';

/**
 * Pure Schema.org JSON-LD builders for AKY Archive.
 * All `url`/`item` fields are absolute URLs on SITE_URL. Render with `<JsonLd data={...} />` (`@/components/seo/JsonLd`).
 */

export function brandLogoImageObject(): Record<string, unknown> {
  return {
    '@type': 'ImageObject',
    url: `${SITE_URL}${BRAND_LOGO_PATH}`,
    width: BRAND_LOGO_WIDTH,
    height: BRAND_LOGO_HEIGHT,
  };
}

export function publisherOrganizationNode(): Record<string, unknown> {
  return {
    '@type': 'GovernmentOrganization',
    name: SITE_PUBLISHER_ORG_NAME,
    url: SITE_URL,
    logo: brandLogoImageObject(),
  };
}

export function organizationSchema(): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'GovernmentOrganization',
    '@id': `${SITE_URL}/#organization`,
    name: SITE_PUBLISHER_ORG_NAME,
    alternateName: ['AKY Archive', 'Kano State Government Digital Archive'],
    url: SITE_URL,
    logo: brandLogoImageObject(),
    description: SITE_META_DESCRIPTION,
    areaServed: 'Kano State, Nigeria',
  };
}

export function websiteSchema(): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: SITE_NAME,
    alternateName: 'AKY Archive',
    url: SITE_URL,
    description: SITE_META_DESCRIPTION,
    inLanguage: 'en-NG',
    publisher: publisherOrganizationNode(),
    potentialAction: {
      '@type': 'SearchAction',
      target: {
        '@type': 'EntryPoint',
        urlTemplate: `${SITE_URL}/search?q={search_term_string}`,
      },
      'query-input': 'required name=search_term_string',
    },
  };
}

export interface BreadcrumbItemInput {
  name: string;
  path: string;
}

/** `Home -> Module` (inner indexes) or `Home -> Module -> Record Title` (detail pages). */
export function breadcrumbSchema(items: BreadcrumbItemInput[]): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: absoluteSiteUrl(item.path),
    })),
  };
}

function toAbsoluteImageList(urls: string[]): string[] {
  const result: string[] = [];
  for (const u of urls) {
    if (!u) continue;
    const abs = u.startsWith('https://') || u.startsWith('http://') ? u : absoluteSiteUrl(u);
    if (!result.includes(abs)) result.push(abs);
  }
  const fallback = `${SITE_URL}${DEFAULT_OG_IMAGE}`;
  if (result.length === 0 || !result.includes(fallback)) {
    result.push(fallback);
  }
  return result;
}

export interface NewsArticleSchemaInput {
  headline: string;
  description: string;
  canonicalPath: string;
  publishedTime: string;
  modifiedTime?: string | null;
  authorName?: string | null;
  category?: string | null;
  /** Already-validated JPEG/PNG image URLs (may be empty -> defaults to official hero OG image). */
  imageUrls?: string[];
}

export function newsArticleSchema(input: NewsArticleSchemaInput): Record<string, unknown> {
  const canonicalUrl = absoluteSiteUrl(input.canonicalPath);
  const authorName = input.authorName && input.authorName.trim() ? input.authorName.trim() : null;
  return {
    '@context': 'https://schema.org',
    '@type': 'NewsArticle',
    headline: input.headline,
    description: input.description,
    url: canonicalUrl,
    mainEntityOfPage: {
      '@type': 'WebPage',
      '@id': canonicalUrl,
    },
    image: toAbsoluteImageList(input.imageUrls ?? []),
    datePublished: input.publishedTime,
    ...(input.modifiedTime ? { dateModified: input.modifiedTime } : {}),
    author: authorName
      ? { '@type': 'Organization', name: authorName }
      : publisherOrganizationNode(),
    publisher: publisherOrganizationNode(),
    ...(input.category && input.category.trim() ? { articleSection: input.category.trim() } : {}),
    inLanguage: 'en-NG',
    isAccessibleForFree: true,
  };
}

export interface DigitalDocumentSchemaInput {
  documentId?: string;
  name: string;
  description: string;
  canonicalPath: string;
  datePublished: string;
  dateModified?: string | null;
  /** True ONLY when verified PDF bytes actually exist in archive Storage (matches Download PDF button). */
  hasPdf: boolean;
  pdfByteSize?: number | null;
  sha256?: string | null;
}

export function digitalDocumentSchema(input: DigitalDocumentSchemaInput): Record<string, unknown> {
  const canonicalUrl = absoluteSiteUrl(input.canonicalPath);
  const doc: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'DigitalDocument',
    name: input.name,
    headline: input.name,
    description: input.description,
    url: canonicalUrl,
    mainEntityOfPage: {
      '@type': 'WebPage',
      '@id': canonicalUrl,
    },
    datePublished: input.datePublished,
    ...(input.dateModified ? { dateModified: input.dateModified } : {}),
    publisher: publisherOrganizationNode(),
    author: publisherOrganizationNode(),
    inLanguage: 'en-NG',
  };

  // Only declare PDF encodingFormat + download contentUrl when verified PDF bytes exist in Storage
  // (matches the rendered Download PDF button, and never points crawlers to a 404 API response).
  if (input.hasPdf && input.documentId) {
    const downloadUrl = `${SITE_URL}/api/documents/${input.documentId}?inline=1`;
    doc.encodingFormat = 'application/pdf';
    doc.contentUrl = downloadUrl;
    doc.distribution = [
      {
        '@type': 'DataDownload',
        contentUrl: downloadUrl,
        encodingFormat: 'application/pdf',
      },
    ];
    if (input.pdfByteSize && input.pdfByteSize > 0) {
      doc.contentSize = `${input.pdfByteSize} B`;
    }
    if (input.sha256 && /^[0-9a-f]{64}$/i.test(input.sha256)) {
      doc.identifier = {
        '@type': 'PropertyValue',
        propertyID: 'SHA-256',
        value: input.sha256.toLowerCase(),
      };
    }
  }

  return doc;
}

export interface ProjectCreativeWorkSchemaInput {
  name: string;
  description: string;
  canonicalPath: string;
  dateModified: string;
  dateCreated?: string | null;
  category?: string | null;
  ministry?: string | null;
  imageUrls?: string[];
}

export function projectCreativeWorkSchema(input: ProjectCreativeWorkSchemaInput): Record<string, unknown> {
  const canonicalUrl = absoluteSiteUrl(input.canonicalPath);
  const about = [input.category, input.ministry]
    .map((x) => (x ? String(x).trim() : ''))
    .filter(Boolean);

  return {
    '@context': 'https://schema.org',
    '@type': 'CreativeWork',
    name: input.name,
    headline: input.name,
    description: input.description,
    url: canonicalUrl,
    mainEntityOfPage: {
      '@type': 'WebPage',
      '@id': canonicalUrl,
    },
    dateModified: input.dateModified,
    ...(input.dateCreated ? { dateCreated: input.dateCreated, datePublished: input.dateCreated } : {}),
    publisher: publisherOrganizationNode(),
    creator: publisherOrganizationNode(),
    location: {
      '@type': 'Place',
      name: 'Kano State, Nigeria',
    },
    contentLocation: {
      '@type': 'Place',
      name: 'Kano State, Nigeria',
    },
    spatialCoverage: 'Kano State, Nigeria',
    ...(about.length > 0 ? { about } : {}),
    image: toAbsoluteImageList(input.imageUrls ?? []),
    inLanguage: 'en-NG',
  };
}
