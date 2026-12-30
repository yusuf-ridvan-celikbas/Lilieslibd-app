import { parseShelfLink } from '@/lib/shelfQr';

/** Etiketteki web bağlantısı (https://…/raf/#<id>) uygulamada açılınca raf ekranına yönlendirilir. */
export function redirectSystemPath({ path }: { path: string; initial: boolean }) {
  const target = parseShelfLink(path);
  if (!target) return path;
  return target.kind === 'all' ? '/shelves' : `/shelf/${target.id}`;
}
