/**
 * Lista de créditos de imagen construida desde los JSON públicos.
 *
 * No hay una lista manual que se quede vieja: se recorren los documentos que la
 * app ya descarga y se recogen los objetos con `credit`/`author`/`license`/
 * `sourceUrl`. Se deduplica por autor + ficha original.
 */
export type ImageCredit = {
  key: string;
  url: string;
  author: string | null;
  credit: string | null;
  license: string | null;
  licenseUrl: string | null;
  sourceUrl: string | null;
  caption: string | null;
};

const isHttp = (value: unknown): value is string =>
  typeof value === 'string' && /^https?:\/\//i.test(value);

function text(value: unknown): string | null {
  return typeof value === 'string' && value.trim() ? value.trim() : null;
}

function visit(value: unknown, out: Map<string, ImageCredit>): void {
  if (Array.isArray(value)) {
    for (const item of value) visit(item, out);
    return;
  }
  if (!value || typeof value !== 'object') return;

  const row = value as Record<string, unknown>;
  const url = isHttp(row.url) ? row.url : null;
  const credit = text(row.credit);
  const author = text(row.author);
  const license = text(row.license);
  const licenseUrl = isHttp(row.licenseUrl) ? row.licenseUrl : null;
  const sourceUrl = isHttp(row.sourceUrl) ? row.sourceUrl : null;
  const caption = text(row.caption) ?? text(row.title);

  if (url && row.kind !== 'video' && (credit || author || license || sourceUrl)) {
    const key = `${(author ?? credit ?? '').toLowerCase()}|${sourceUrl ?? ''}`;
    const current = out.get(key);
    if (!current) {
      out.set(key, { key, url, author, credit, license, licenseUrl, sourceUrl, caption });
    } else {
      // La misma foto puede repetirse con distinto caption: se conserva la
      // primera ficha y se completa lo que falte, sin duplicar filas.
      out.set(key, {
        ...current,
        author: current.author ?? author,
        credit: current.credit ?? credit,
        license: current.license ?? license,
        licenseUrl: current.licenseUrl ?? licenseUrl,
        sourceUrl: current.sourceUrl ?? sourceUrl,
        caption: current.caption ?? caption,
      });
    }
  }

  for (const item of Object.values(row)) visit(item, out);
}

export function collectImageCredits(documents: readonly unknown[]): ImageCredit[] {
  const out = new Map<string, ImageCredit>();
  for (const document of documents) visit(document, out);
  return [...out.values()].sort((a, b) =>
    (a.author ?? a.credit ?? a.sourceUrl ?? a.url).localeCompare(
      b.author ?? b.credit ?? b.sourceUrl ?? b.url,
      'es',
    ),
  );
}
