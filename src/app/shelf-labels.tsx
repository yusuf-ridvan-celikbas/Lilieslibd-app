import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { useLocations } from '@/api/hooks';
import { Button, Card, Chip, errorMessage, ErrorState, ListRow, Loading, Screen, Txt } from '@/components/ui';
import { printLabels, shareLabels, type LabelSize, type ShelfLabel } from '@/lib/shelfLabels';
import { ALL_SHELVES_LINK, shelfLink, shelfName } from '@/lib/shelfQr';
import { useTheme } from '@/theme/SettingsProvider';
import { space } from '@/theme/tokens';

const GENERAL = 'general';

/** Seçilen rafların QR etiketlerini A4 PDF olarak yazdırır / paylaşır. */
export default function ShelfLabelsScreen() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const locations = useLocations();
  // Varsayılan hepsi seçili; sadece çıkarılanlar tutulur.
  const [excluded, setExcluded] = useState<string[]>([]);
  const [size, setSize] = useState<LabelSize>('small');
  const [busy, setBusy] = useState<'print' | 'share' | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (locations.isError) return <ErrorState error={locations.error} onRetry={() => void locations.refetch()} />;
  if (!locations.data) return <Loading />;

  const options: (ShelfLabel & { id: string })[] = [
    { id: GENERAL, title: t('shelves.generalTitle'), subtitle: t('shelves.generalSubtitle'), link: ALL_SHELVES_LINK },
    ...locations.data.map((l) => ({ id: l.id, title: shelfName(l), subtitle: l.room, link: shelfLink(l.id) })),
  ];
  const selected = options.filter((o) => !excluded.includes(o.id));

  async function run(kind: 'print' | 'share') {
    setBusy(kind);
    setError(null);
    try {
      if (kind === 'print') await printLabels(selected, size);
      else await shareLabels(selected, size, t('shelves.sharePdf'));
    } catch (err) {
      setError(errorMessage(err, t));
    } finally {
      setBusy(null);
    }
  }

  return (
    <Screen edgeTop={false}>
      <Txt muted style={{ marginBottom: space.md }}>
        {t('shelves.labelsHint')}
      </Txt>
      <View style={{ flexDirection: 'row', gap: space.sm, marginBottom: space.lg }}>
        <Chip label={t('shelves.small')} active={size === 'small'} onPress={() => setSize('small')} />
        <Chip label={t('shelves.large')} active={size === 'large'} onPress={() => setSize('large')} />
      </View>

      <View style={{ flexDirection: 'row', gap: space.sm }}>
        <Button label={t('shelves.print')} icon="print-outline" style={{ flex: 1 }} loading={busy === 'print'} disabled={!!busy || !selected.length} onPress={() => run('print')} />
        <Button label={t('shelves.sharePdf')} icon="share-outline" variant="secondary" style={{ flex: 1 }} loading={busy === 'share'} disabled={!!busy || !selected.length} onPress={() => run('share')} />
      </View>
      {error ? (
        <Txt size="small" color={colors.danger} style={{ marginTop: space.sm }}>
          {error}
        </Txt>
      ) : null}

      <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: space.lg, marginBottom: space.sm }}>
        <Txt muted style={{ flex: 1 }}>
          {t('shelves.selected', { count: selected.length })}
        </Txt>
        <Button
          small
          variant="ghost"
          label={excluded.length ? t('shelves.selectAll') : t('shelves.selectNone')}
          onPress={() => setExcluded(excluded.length ? [] : options.map((o) => o.id))}
        />
      </View>
      <Card style={{ paddingVertical: space.xs }}>
        {options.map((o) => {
          const on = !excluded.includes(o.id);
          return (
            <ListRow
              key={o.id}
              icon={o.id === GENERAL ? 'library-outline' : 'albums-outline'}
              label={o.title}
              detail={o.subtitle}
              onPress={() => setExcluded((x) => (on ? [...x, o.id] : x.filter((i) => i !== o.id)))}
              right={<Ionicons name={on ? 'checkbox' : 'square-outline'} size={22} color={on ? colors.accentText : colors.textFaint} />}
            />
          );
        })}
      </Card>
    </Screen>
  );
}
