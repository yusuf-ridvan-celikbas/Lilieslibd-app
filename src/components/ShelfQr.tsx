import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { printLabels, shareLabels, type ShelfLabel } from '@/lib/shelfLabels';
import { qrPath } from '@/lib/shelfQr';
import { useTheme } from '@/theme/SettingsProvider';
import { radius, space } from '@/theme/tokens';

import { Button, errorMessage, Sheet, Txt } from './ui';

/** Koyu temada da siyah-beyaz: okuyucular ters renkli kodları tanımayabilir. */
export function QrCode({ value, size }: { value: string; size: number }) {
  const { size: box, d } = useMemo(() => qrPath(value), [value]);
  return (
    <View style={{ width: size, height: size, backgroundColor: '#FFFFFF' }}>
      <Svg width={size} height={size} viewBox={`0 0 ${box} ${box}`}>
        <Path d={d} fill="#000000" />
      </Svg>
    </View>
  );
}

/** Tek bir rafın (ya da genel) QR kodu: göster, yazdır, PDF olarak paylaş. */
export function ShelfQrSheet({ label, onClose }: { label: ShelfLabel; onClose: () => void }) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const [busy, setBusy] = useState<'print' | 'share' | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function run(kind: 'print' | 'share') {
    setBusy(kind);
    setError(null);
    try {
      if (kind === 'print') await printLabels([label], 'large');
      else await shareLabels([label], 'large', t('shelves.sharePdf'));
    } catch (err) {
      setError(errorMessage(err, t));
    } finally {
      setBusy(null);
    }
  }

  return (
    <Sheet visible onClose={onClose} title={t('shelves.qr')}>
      <View style={styles.card}>
        <QrCode value={label.link} size={240} />
        <Txt weight="700" center color="#000000" numberOfLines={2}>
          {label.title}
        </Txt>
        {label.subtitle ? (
          <Txt size="small" center color="#444444" numberOfLines={1}>
            {label.subtitle}
          </Txt>
        ) : null}
      </View>
      <Txt size="small" muted center style={{ marginVertical: space.md }}>
        {t('shelves.qrHint')}
      </Txt>
      {error ? (
        <Txt size="small" center color={colors.danger} style={{ marginBottom: space.md }}>
          {error}
        </Txt>
      ) : null}
      <View style={{ flexDirection: 'row', gap: space.sm }}>
        <Button label={t('shelves.print')} icon="print-outline" style={{ flex: 1 }} loading={busy === 'print'} disabled={!!busy} onPress={() => run('print')} />
        <Button label={t('shelves.sharePdf')} icon="share-outline" variant="secondary" style={{ flex: 1 }} loading={busy === 'share'} disabled={!!busy} onPress={() => run('share')} />
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  card: { alignSelf: 'center', alignItems: 'center', backgroundColor: '#FFFFFF', borderRadius: radius.md, padding: space.md, gap: 2, maxWidth: 280 },
});
