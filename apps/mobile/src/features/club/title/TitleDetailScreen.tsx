import { Stack } from 'expo-router';
import { useMemo, useState } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { SegmentedControl } from '@/components/SegmentedControl';
import { Card } from '@/components/Screen';
import { EmptyState, ErrorState, LoadingState } from '@/components/StateViews';
import { HeroCard } from '@/components/ui';
import { useTitleDetail, useTitles } from '@/data/queries';
import type { TitleEditionT } from '@/data/schemas';
import {
  availableSections,
  compactHeading,
  type TitleSectionId,
} from '@/features/club/title/logic';
import { MatchSection } from '@/features/club/title/MatchSection';
import { MultimediaSection } from '@/features/club/title/MultimediaSection';
import { SeasonSection } from '@/features/club/title/SeasonSection';
import { SummarySection } from '@/features/club/title/SummarySection';
import { spacing, text } from '@/theme/tokens';
import { useReducedMotion } from '@/theme/useReducedMotion';
import { useTheme } from '@/theme/useTheme';

const DEPOR_NAME = /deportivo/i;

/** Marcador editorial: global en eliminatorias a doble partido. */
function scoreChips(
  edition: TitleEditionT | null,
  t: (key: string, values?: Record<string, unknown>) => string,
): string[] {
  const match = edition?.finalMatch;
  if (!match) return [];
  if (match.aggregate) return [t('club.titulos.aggregateScore', { score: match.aggregate })];
  if (match.homeGoals !== null && match.awayGoals !== null) {
    return [`${match.homeGoals}–${match.awayGoals}`];
  }
  return [];
}

function rivalOf(edition: TitleEditionT | null): string | null {
  const match = edition?.finalMatch;
  if (!match) return null;
  if (match.home && DEPOR_NAME.test(match.home)) return match.away;
  if (match.away && DEPOR_NAME.test(match.away)) return match.home;
  return null;
}

/**
 * Ficha rica de una edición del palmarés.
 *
 * - Hero con la mejor foto disponible (la del club o la del trofeo) y el
 *   marcador de la final como chips.
 * - Las pestañas solo existen para secciones con contenido; con una sola
 *   sección, el control desaparece.
 * - Montaje perezoso: solo se monta la sección activa.
 */
export function TitleDetailScreen({ slug }: { slug: string | null }) {
  const { t, i18n } = useTranslation();
  const { colors } = useTheme();
  const reducedMotion = useReducedMotion();
  const query = useTitleDetail(slug);
  const titles = useTitles();
  const edition =
    titles.data?.editions.find(
      (item) => item.detailSlug === slug || item.slug === slug,
    ) ?? null;
  // La pestaña se reinicia cuando cambia el slug sin un efecto: se guarda el
  // slug junto a la sección y se deriva `resumen` si ya no coincide.
  const [tab, setTab] = useState<{ slug: string | null; id: TitleSectionId }>({
    slug,
    id: 'resumen',
  });
  const [scrollY] = useState(() => new Animated.Value(0));

  const onScroll = useMemo(
    () =>
      Animated.event([{ nativeEvent: { contentOffset: { y: scrollY } } }], {
        // La altura de la barra compacta no admite el driver nativo.
        useNativeDriver: false,
      }),
    [scrollY],
  );

  const detail = query.data ?? null;
  const sections = detail ? availableSections(detail) : [];
  const single = sections.length <= 1;
  const active = tab.slug === slug ? tab.id : 'resumen';
  const setActive = (id: TitleSectionId) => setTab({ slug, id });
  const current = sections.includes(active) ? active : (sections[0] ?? 'resumen');
  const compactOpacity = scrollY.interpolate({
    inputRange: [0, 56],
    outputRange: [0, 1],
    extrapolate: 'clamp',
  });
  const compactHeight = scrollY.interpolate({
    inputRange: [0, 56],
    // Deja sitio al texto al 200 % de tamaño.
    outputRange: [0, 48],
    extrapolate: 'clamp',
  });

  const screenOptions = (
    <Stack.Screen
      options={{ title: detail ? `${detail.competition} ${detail.year}` : t('club.titulos.title') }}
    />
  );

  if (!slug) {
    return (
      <View style={styles.state}>
        {screenOptions}
        <EmptyState message={t('titleDetail.notFound')} />
      </View>
    );
  }

  if (query.isPending) {
    return (
      <View style={styles.state}>
        {screenOptions}
        <LoadingState />
      </View>
    );
  }

  if (query.isError) {
    return (
      <View style={styles.state}>
        {screenOptions}
        <ErrorState onRetry={() => void query.refetch()} />
      </View>
    );
  }

  if (!detail) {
    return (
      <View style={styles.state}>
        {screenOptions}
        <EmptyState message={t('titleDetail.notFound')} />
      </View>
    );
  }

  if (sections.length === 0) {
    return (
      <View style={styles.state}>
        {screenOptions}
        <EmptyState message={t('titleDetail.empty')} />
      </View>
    );
  }

  const heroImage =
    detail.hero?.url ??
    edition?.media.find((media) => media.kind === 'photo')?.url ??
    edition?.media[0]?.url ??
    null;
  const chips = scoreChips(edition, t);
  const rival = rivalOf(edition);

  return (
    <View style={styles.root} testID="title-detail-screen">
      {screenOptions}
      <Animated.ScrollView
        contentContainerStyle={styles.content}
        onScroll={onScroll}
        scrollEventThrottle={16}
        style={{ backgroundColor: colors.background }}
        testID="title-detail-scroll"
      >
        <HeroCard
          chips={chips}
          height={252}
          image={heroImage}
          overline={detail.season ? `${detail.year} · ${detail.season}` : String(detail.year)}
          style={styles.hero}
          subtitle={detail.headline}
          testID="title-detail-hero"
          title={detail.competition}
        />

        {detail.summary || rival ? (
          <Card>
            <View style={styles.summary}>
              {rival ? (
                <Text
                  style={{
                    color: colors.primary,
                    ...text.caption,
                    fontWeight: '800',
                    letterSpacing: 0.6,
                  }}
                >
                  {t('club.titulos.finalAgainst', { rival }).toUpperCase()}
                </Text>
              ) : null}
              {detail.summary ? (
                <Text style={{ color: colors.text, ...text.body }}>{detail.summary}</Text>
              ) : null}
            </View>
          </Card>
        ) : null}

        {single ? null : (
          <View
            style={[
              styles.sticky,
              { backgroundColor: colors.background, borderBottomColor: colors.border },
            ]}
            testID="title-detail-tabs"
          >
            {reducedMotion ? null : (
              <Animated.View
                style={{ opacity: compactOpacity, height: compactHeight, overflow: 'hidden' }}
              >
                <Text
                  numberOfLines={1}
                  style={{ color: colors.textMuted, ...text.caption, fontWeight: '700' }}
                >
                  {compactHeading(detail)}
                </Text>
              </Animated.View>
            )}
            <SegmentedControl<TitleSectionId>
              onChange={setActive}
              options={sections.map((id) => ({
                value: id,
                label: t(`titleDetail.sections.${id}`),
              }))}
              scroll={sections.length > 2}
              value={current}
            />
          </View>
        )}

        <View style={styles.section} testID={`title-detail-section-${current}`}>
          {current === 'resumen' ? <SummarySection detail={detail} /> : null}
          {current === 'partido' ? (
            <MatchSection detail={detail} edition={edition} locale={i18n.language} />
          ) : null}
          {current === 'temporada' ? <SeasonSection detail={detail} /> : null}
          {current === 'multimedia' ? (
            <MultimediaSection detail={detail} edition={edition} locale={i18n.language} />
          ) : null}
        </View>
      </Animated.ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { paddingHorizontal: spacing.md, paddingBottom: spacing.lg, gap: spacing.md },
  hero: { marginTop: spacing.md },
  summary: { gap: spacing.xs },
  sticky: {
    paddingVertical: spacing.sm,
    gap: spacing.xs,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  section: {},
  state: { flex: 1, padding: spacing.md },
});
