import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FlatList, View } from 'react-native';

import { useBooks, useLocations } from '@/api/hooks';
import { BookRow } from '@/components/book';
import { ShelfQrSheet } from '@/components/ShelfQr';
import { Button, EmptyState, ErrorState, IconButton, Loading, Txt } from '@/components/ui';
import { shelfLink, shelfName } from '@/lib/shelfQr';
import { useTheme } from '@/theme/SettingsProvider';
import { space } from '@/theme/tokens';

/** Bir rafta şu an duran kitaplar — rafın QR kodu bu ekranı açar. id="none": rafsız kitaplar. */
export default function ShelfScreen() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const unshelved = id === 'none';
  const locations = useLocations();
  const query = useBooks({ location_id: id, in_library: true });
  const [qrOpen, setQrOpen] = useState(false);

  const books = useMemo(() => query.data?.pages.flatMap((p) => p.data) ?? [], [query.data]);
  const total = query.data?.pages[0]?.meta.total;
  const shelf = locations.data?.find((l) => l.id === id);

  if (locations.isError) return <ErrorState error={locations.error} onRetry={() => void locations.refetch()} />;
  if (!locations.data) return <Loading />;
  if (!shelf && !unshelved) {
    return (
      <EmptyState icon="albums-outline" message={t('shelves.notFound')}>
        <Button label={t('shelves.seeAll')} variant="secondary" onPress={() => router.replace('/shelves')} />
      </EmptyState>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <FlatList
        data={books}
        keyExtractor={(b) => b.id}
        contentContainerStyle={{ padding: space.lg, paddingBottom: 80, gap: space.sm }}
        renderItem={({ item }) => <BookRow book={item} />}
        onEndReachedThreshold={0.4}
        onEndReached={() => query.hasNextPage && !query.isFetchingNextPage && query.fetchNextPage()}
        ListHeaderComponent={
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, marginBottom: space.md }}>
            <View style={{ flex: 1 }}>
              <Txt size="title" serif weight="600">
                {shelf ? shelf.display_name : t('shelves.unshelved')}
              </Txt>
              {total !== undefined ? <Txt muted>{t('shelves.bookCount', { count: total })}</Txt> : null}
            </View>
            {shelf ? <IconButton icon="qr-code-outline" label={t('shelves.qr')} onPress={() => setQrOpen(true)} /> : null}
          </View>
        }
        ListEmptyComponent={
          query.isLoading ? (
            <Loading />
          ) : query.isError ? (
            <ErrorState error={query.error} onRetry={() => void query.refetch()} />
          ) : (
            <EmptyState icon="library-outline" message={t('shelves.emptyShelf')} />
          )
        }
        ListFooterComponent={query.isFetchingNextPage ? <Loading /> : undefined}
      />
      {qrOpen && shelf ? (
        <ShelfQrSheet label={{ title: shelfName(shelf), subtitle: shelf.room, link: shelfLink(shelf.id) }} onClose={() => setQrOpen(false)} />
      ) : null}
    </View>
  );
}
