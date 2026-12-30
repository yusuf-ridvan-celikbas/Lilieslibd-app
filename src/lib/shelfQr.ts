import createQr from 'qrcode-generator';

import type { Location } from '@/api/types';

/**
 * Raf QR kodları. Kodun içinde kitap listesi değil sadece bir bağlantı var;
 * kitaplar yer değiştirince ya da rafın adı değişince etiketi yeniden
 * basmak gerekmez.
 *
 * DİKKAT: Bu bağlantı biçimi basılıp raflara yapıştırılıyor — DEĞİŞTİRİLEMEZ.
 * Uygulamanın adı/şeması değişse bile parseShelfLink bunları tanımaya devam etmeli.
 */
const PREFIX = 'lilieslibd://';
export const ALL_SHELVES_LINK = `${PREFIX}shelves`;
export const shelfLink = (id: string) => `${PREFIX}shelf/${id}`;

/** Odanın altında gösterilen kısa ad (Raf 2 / Sol). */
export const shelfName = (l: Location) => l.label || [l.shelf, l.position].filter(Boolean).join(' / ');

export type ShelfTarget = { kind: 'all' } | { kind: 'shelf'; id: string };

/** Okutulan metin bizim raf bağlantımızsa hedefi, değilse null döner. */
export function parseShelfLink(raw: string): ShelfTarget | null {
  const text = raw.trim();
  if (/^lilieslibd:\/\/\/?shelves\/?$/i.test(text)) return { kind: 'all' };
  const match = /^lilieslibd:\/\/\/?shelf\/([\w-]+)\/?$/i.exec(text);
  return match ? { kind: 'shelf', id: match[1] } : null;
}

/** QR standardının istediği boş kenar (modül). */
const QUIET_ZONE = 4;

/** QR'ın SVG yolu; hem ekranda (react-native-svg) hem PDF'te aynı çizim kullanılır. */
export function qrPath(value: string): { size: number; d: string } {
  const qr = createQr(0, 'M');
  qr.addData(value);
  qr.make();
  const n = qr.getModuleCount();
  let d = '';
  for (let row = 0; row < n; row++) {
    for (let col = 0; col < n; ) {
      let run = 0;
      while (col + run < n && qr.isDark(row, col + run)) run++;
      if (run) d += `M${col + QUIET_ZONE} ${row + QUIET_ZONE}h${run}v1h-${run}z`;
      col += run || 1;
    }
  }
  return { size: n + QUIET_ZONE * 2, d };
}
