import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { useLocations, useShelfCounts } from '@/api/hooks';
import type { Location } from '@/api/types';
import { ShelfQrSheet } from '@/components/ShelfQr';
import { Button, Card, EmptyState, ErrorState, ListRow, Loading, Screen, Txt } from '@/components/ui';
import { ALL_SHELVES_LINK, shelfName } from '@/lib/shelfQr';
import { space } from '@/theme/tokens';

/** Bütün raflar, odalara göre — genel QR kodu bu ekranı açar. */
export default function ShelvesScreen() {
  const { t } = useTranslation();
  const locations = useLocations();
  const counts = useShelfCounts();
  const [qrOpen, setQrOpen] = useState(false);

  const rooms = useMemo(() => {
    const map = new Map<string, Location[]>();
    for (const l of locations.data ?? []) map.set(l.room, [...(map.get(l.room) ?? []), l]);
    return [...map];
  }, [locations.data]);

  const failed = locations.isError ? locations : counts.isError ? counts : null;
  if (failed) return <ErrorState error={failed.error} onRetry={() => void failed.refetch()} />;
  if (!locations.data || !counts.data) return <Loading />;

  const unshelved = counts.data.none ?? 0;
  const count = (id: string) => t('shelves.bookCount', { count: counts.data[id] ?? 0 });

  return (
    <Screen edgeTop={false}>
      <Button label={t('shelves.scan')} icon="scan-outline" onPress={() => router.push('/scan')} />
      {rooms.length ? (
        <View style={styles.actions}>
          <Button label={t('shelves.generalQr')} icon="qr-code-outline" variant="secondary" small style={{ flex: 1 }} onPress={() => setQrOpen(true)} />
          <Button label={t('shelves.labels')} icon="print-outline" variant="secondary" small style={{ flex: 1 }} onPress={() => router.push('/shelf-labels')} />
        </View>
      ) : (
        <EmptyState icon="albums-outline" message={t('shelves.empty')}>
          <Button label={t('shelves.addShelf')} variant="secondary" onPress={() => router.push({ pathname: '/manage', params: { kind: 'locations' } })} />
        </EmptyState>
      )}

      {rooms.map(([room, shelves]) => (
        <View key={room}>
          <Txt size="small" muted weight="600" style={styles.group}>
            {room}
          </Txt>
          <Card style={styles.card}>
            {shelves.map((l) => (
              <ListRow
                key={l.id}
                icon="albums-outline"
                label={shelfName(l)}
                detail={count(l.id)}
                onPress={() => router.push(`/shelf/${l.id}`)}
              />
            ))}
          </Card>
        </View>
      ))}

      {unshelved ? (
        <Card style={[styles.card, { marginTop: space.lg }]}>
          <ListRow icon="help-circle-outline" label={t('shelves.unshelved')} detail={count('none')} onPress={() => router.push('/shelf/none')} />
        </Card>
      ) : null}

      {qrOpen ? (
        <ShelfQrSheet label={{ title: t('shelves.generalTitle'), subtitle: t('shelves.generalSubtitle'), link: ALL_SHELVES_LINK }} onClose={() => setQrOpen(false)} />
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  actions: { flexDirection: 'row', gap: space.sm, marginTop: space.sm },
  group: { marginTop: space.lg, marginBottom: space.sm, marginLeft: space.xs },
  card: { paddingVertical: space.xs },
});
