import { Stack, useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Screen } from '@/components/Screen';
import { EmptyState } from '@/components/StateViews';
import { useClub } from '@/data/queries';
import { AnthemDetail } from '@/features/club/AnthemDetail';
import { ClubGate } from '@/features/club/ClubGate';

function single(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export default function AnthemScreen() {
  const { t } = useTranslation();
  const params = useLocalSearchParams<{
    id?: string | string[];
    play?: string | string[];
  }>();
  const id = single(params.id);
  const autoplay = single(params.play) === '1';
  const query = useClub();
  const anthem = query.data?.anthems.find((item) => item.id === id) ?? null;
  const title = anthem?.title ?? t('club.sections.himnos.title');

  return (
    <Screen>
      <Stack.Screen options={{ title }} />
      <ClubGate query={query}>
        {(club) => {
          const current = club.anthems.find((item) => item.id === id) ?? null;
          return current ? (
            <AnthemDetail anthem={current} autoplay={autoplay} />
          ) : (
            <EmptyState message={t('club.himnos.notFound')} />
          );
        }}
      </ClubGate>
    </Screen>
  );
}
