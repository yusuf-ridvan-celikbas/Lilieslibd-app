import { File, Paths } from 'expo-file-system';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';

import { qrPath } from './shelfQr';

export type ShelfLabel = { title: string; subtitle?: string; link: string };

/**
 * Bütün raflar için tek standart etiket: raf kenarına sığar, QR solda, yazı sağda.
 * A4 (210 × 297 mm), 10 mm kenar boşluğuyla; ölçüler mm, yazılar pt.
 */
const LABEL = { qr: 15.6, width: 37.5, height: 16, columns: 5, rows: 17, title: 8, subtitle: 6.5 } as const;

const escapeHtml = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export function labelsHtml(labels: ShelfLabel[]): string {
  const l = LABEL;
  const perPage = l.columns * l.rows;
  const pages: string[] = [];
  for (let i = 0; i < labels.length; i += perPage) {
    const cells = labels.slice(i, i + perPage).map((label) => {
      const { size: box, d } = qrPath(label.link);
      return `<div class="label"><svg viewBox="0 0 ${box} ${box}" shape-rendering="crispEdges"><path d="${d}"/></svg>
        <div class="text"><div class="title">${escapeHtml(label.title)}</div>
        ${label.subtitle ? `<div class="subtitle">${escapeHtml(label.subtitle)}</div>` : ''}</div></div>`;
    });
    pages.push(`<div class="page">${cells.join('')}</div>`);
  }
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><style>
    @page { size: 210mm 297mm; margin: 0; }
    * { box-sizing: border-box; }
    html, body { margin: 0; padding: 0; background: #fff; color: #000; font-family: sans-serif; }
    .page { width: 210mm; height: 296mm; padding: 10mm; overflow: hidden; break-after: page; }
    .page:last-child { break-after: auto; }
    .label { float: left; display: flex; align-items: center; width: ${l.width}mm; height: ${l.height}mm; overflow: hidden; border: 0.2mm dashed #bbb; }
    svg { flex: none; width: ${l.qr}mm; height: ${l.qr}mm; }
    .text { flex: 1; min-width: 0; padding-right: 1mm; line-height: 1.2; }
    .title { font-size: ${l.title}pt; font-weight: bold; overflow: hidden; overflow-wrap: anywhere; display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; }
    .subtitle { font-size: ${l.subtitle}pt; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  </style></head><body>${pages.join('')}</body></html>`;
}

/** A4 = 595 × 842 pt (expo-print 72 PPI kullanır). */
async function createPdf(labels: ShelfLabel[]): Promise<string> {
  const { uri } = await Print.printToFileAsync({ html: labelsHtml(labels), width: 595, height: 842, textZoom: 100 });
  return uri;
}

export async function printLabels(labels: ShelfLabel[]): Promise<void> {
  await Print.printAsync({ uri: await createPdf(labels) });
}

export async function shareLabels(labels: ShelfLabel[], dialogTitle: string): Promise<void> {
  const pdf = new File(await createPdf(labels));
  const named = new File(Paths.cache, 'lilieslibd-raf-etiketleri.pdf');
  if (named.exists) named.delete();
  named.create();
  named.write(await pdf.bytes());
  await Sharing.shareAsync(named.uri, { mimeType: 'application/pdf', UTI: 'com.adobe.pdf', dialogTitle });
}
