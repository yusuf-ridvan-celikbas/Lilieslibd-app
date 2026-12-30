import { File, Paths } from 'expo-file-system';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';

import { qrPath } from './shelfQr';

export type ShelfLabel = { title: string; subtitle?: string; link: string };
export type LabelSize = 'small' | 'large';

/** A4 (210 × 297 mm), 10 mm kenar boşluğuyla; ölçüler mm. */
const LAYOUT = {
  small: { qr: 40, width: 47, height: 55, columns: 4, rows: 5, title: 10, subtitle: 7.5 },
  large: { qr: 60, width: 63, height: 78, columns: 3, rows: 3, title: 14, subtitle: 10 },
} as const;

const escapeHtml = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export function labelsHtml(labels: ShelfLabel[], size: LabelSize): string {
  const l = LAYOUT[size];
  const perPage = l.columns * l.rows;
  const pages: string[] = [];
  for (let i = 0; i < labels.length; i += perPage) {
    const cells = labels.slice(i, i + perPage).map((label) => {
      const { size: box, d } = qrPath(label.link);
      return `<div class="label"><svg viewBox="0 0 ${box} ${box}" shape-rendering="crispEdges"><path d="${d}"/></svg>
        <div class="title">${escapeHtml(label.title)}</div>
        ${label.subtitle ? `<div class="subtitle">${escapeHtml(label.subtitle)}</div>` : ''}</div>`;
    });
    pages.push(`<div class="page">${cells.join('')}</div>`);
  }
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><style>
    @page { size: 210mm 297mm; margin: 0; }
    * { box-sizing: border-box; }
    html, body { margin: 0; padding: 0; background: #fff; color: #000; font-family: sans-serif; }
    .page { width: 210mm; height: 296mm; padding: 10mm; overflow: hidden; break-after: page; }
    .page:last-child { break-after: auto; }
    .label { float: left; width: ${l.width}mm; height: ${l.height}mm; overflow: hidden; text-align: center; border: 0.2mm dashed #bbb; }
    svg { display: block; width: ${l.qr}mm; height: ${l.qr}mm; margin: 0.5mm auto 0; }
    .title, .subtitle { padding: 0 2mm; line-height: 1.2; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .title { font-size: ${l.title}pt; font-weight: bold; }
    .subtitle { font-size: ${l.subtitle}pt; }
  </style></head><body>${pages.join('')}</body></html>`;
}

/** A4 = 595 × 842 pt (expo-print 72 PPI kullanır). */
async function createPdf(labels: ShelfLabel[], size: LabelSize): Promise<string> {
  const { uri } = await Print.printToFileAsync({ html: labelsHtml(labels, size), width: 595, height: 842, textZoom: 100 });
  return uri;
}

export async function printLabels(labels: ShelfLabel[], size: LabelSize): Promise<void> {
  await Print.printAsync({ uri: await createPdf(labels, size) });
}

export async function shareLabels(labels: ShelfLabel[], size: LabelSize, dialogTitle: string): Promise<void> {
  const pdf = new File(await createPdf(labels, size));
  const named = new File(Paths.cache, 'lilieslibd-raf-etiketleri.pdf');
  if (named.exists) named.delete();
  named.create();
  named.write(await pdf.bytes());
  await Sharing.shareAsync(named.uri, { mimeType: 'application/pdf', UTI: 'com.adobe.pdf', dialogTitle });
}
