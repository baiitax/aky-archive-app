import type { ReactElement } from 'react';

export type JsonLdData = Record<string, unknown> | Record<string, unknown>[];

/**
 * Server-rendered Schema.org JSON-LD component.
 * Escapes every `<` as \u003c so database strings (titles, descriptions, names) can never
 * close the script tag or inject markup/script payloads into the page.
 */
export function JsonLd({ data }: { data: JsonLdData }): ReactElement {
  const serialized = JSON.stringify(data).replaceAll('<', '\\u003c');
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serialized }} />;
}

export default JsonLd;
