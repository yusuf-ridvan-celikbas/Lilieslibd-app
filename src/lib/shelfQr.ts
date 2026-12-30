import createQr from 'qrcode-generator';

import type { Location } from '@/api/types';

/**
 * Raf QR kodları. Kodun içinde kitap listesi değil sadece bir bağlantı var;
 * kitaplar yer değiştirince ya da rafın adı değişince etiketi yeniden
 * basmak gerekmez.
 *
 * Uygulaması olmayan biri okutursa basit bir tanıtım sayfası açılır
 * (yusuf-ridvan-celikbas.github.io deposu). Raf kimliği # işaretinden sonra
 * olduğu için tarayıcı onu sunucuya hiç göndermez.
 *
 * DİKKAT: Bu adres basılıp raflara yapıştırılıyor — DEĞİŞTİRİLEMEZ. Adres bir gün
 * değişse bile parseShelfLink eskilerini tanımaya devam etmeli. app.json'daki
 * intentFilters ile aynı olmalı.
 */
export const ALL_SHELVES_LINK = 'https://yusuf-ridvan-celikbas.github.io/raf/';
export const shelfLink = (id: string) => `${ALL_SHELVES_LINK}#${id}`;

/** Odanın altında gösterilen kısa ad (Raf 2 / Sol). */
export const shelfName = (l: Location) => l.label || [l.shelf, l.position].filter(Boolean).join(' / ');

export type ShelfTarget = { kind: 'all' } | { kind: 'shelf'; id: string };

/** Okutulan metin bizim raf bağlantımızsa hedefi, değilse null döner (lilieslibd:// biçimi web sayfasındaki düğme içindir). */
export function parseShelfLink(raw: string): ShelfTarget | null {
  const text = raw.trim();
  if (/^lilieslibd:\/\/\/?shelves\/?$/i.test(text)) return { kind: 'all' };
  const match =
    /^https:\/\/yusuf-ridvan-celikbas\.github\.io\/raf\/?(?:#([\w-]*))?$/i.exec(text) ??
    /^lilieslibd:\/\/\/?shelf\/([\w-]+)\/?$/i.exec(text);
  if (!match) return null;
  return match[1] ? { kind: 'shelf', id: match[1] } : { kind: 'all' };
}

/** QR standardının istediği boş kenar (modül). */
const QUIET_ZONE = 4;

/**
 * QR'ın SVG yolu; hem ekranda (react-native-svg) hem PDF'te aynı çizim kullanılır.
 * 'L' daha az kare demek: aynı ölçüde kareler büyür, çok küçük etiketler daha kolay okunur.
 */
export function qrPath(value: string): { size: number; d: string } {
  const qr = createQr(0, 'L');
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
