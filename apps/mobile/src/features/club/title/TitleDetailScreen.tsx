import { Stack } from 'expo-router';
import { useMemo, useState } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { ConfidenceBadge } from '@/components/club/Editorial';
import { PosterCard } from '@/components/design/DesignSystem';
import { SegmentedControl } from '@/components/SegmentedControl';
import { EmptyState, ErrorState, LoadingState } from '@/components/StateViews';
import { useTitleDetail } from '@/data/queries';
import {
  availableSections,
  compactHeading,
  type TitleSectionId,
} from '@/features/club/title/logic';
import { MatchSection } from '@/features/club/title/MatchSection';
import { MultimediaSection } from '@/features/club/title/MultimediaSection';
import { SeasonSection } from '@/features/club/title/SeasonSection';
import { SummarySection } from '@/features/club/title/SummarySection';
import { spacing, text, typography } from '@/theme/tokens';
import { useReducedMotion } from '@/theme/useReducedMotion';
import { useTheme } from '@/theme/useTheme';

/**
 * Ficha rica de una edición del palmarés.
 *
 * - Hero colapsable: la cabecera grande se va con el scroll y una barra
 *   compacta (año · competición) aparece bajo el control segmentado.
 * - Las pestañas solo existen para secciones con contenido; con una sola
 *   sección, el control desaparece.
 * - Montaje perezoso: solo se monta la sección activa.
 */
export function TitleDetailScreen({ slug }: { slug: string | null }) {
  const { t, i18n } = useTranslation();
  const { colors } = useTheme();
  const reducedMotion = useReducedMotion();
  const query = useTitleDetail(slug);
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

  return (
    <View style={styles.root} testID="title-detail-screen">
      {screenOptions}
      <Animated.ScrollView
        contentContainerStyle={styles.content}
        onScroll={onScroll}
        scrollEventThrottle={16}
        stickyHeaderIndices={single ? undefined : [1]}
        style={{ backgroundColor: colors.background }}
        testID="title-detail-scroll"
      >
        <PosterCard style={styles.hero}>
          <View style={styles.heroTop}>
            <Text
              accessibilityLabel={String(detail.year)}
              adjustsFontSizeToFit
              numberOfLines={1}
              style={{
                color: colors.poster.accent,
                fontFamily: typography.numeric,
                ...text.display,
              }}
            >
              {detail.year}
            </Text>
            <ConfidenceBadge status={detail.status} />
          </View>
          <Text
            accessibilityRole="header"
            style={{
              color: colors.poster.text,
              fontFamily: typography.headline,
              ...text.heading,
            }}
          >
            {detail.competition}
          </Text>
          {detail.season ? (
            <Text style={{ color: colors.poster.muted, ...text.body }}>
              {t('titleDetail.season')} {detail.season}
            </Text>
          ) : null}
          {detail.headline ? (
            <Text
              style={{
                color: colors.poster.text,
                fontFamily: typography.headline,
                ...text.subtitle,
              }}
            >
              {detail.headline}
            </Text>
          ) : null}
          {detail.summary ? (
            <Text style={{ color: colors.poster.muted, ...text.body }}>{detail.summary}</Text>
          ) : null}
        </PosterCard>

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
          {current === 'partido' ? <MatchSection detail={detail} locale={i18n.language} /> : null}
          {current === 'temporada' ? <SeasonSection detail={detail} /> : null}
          {current === 'multimedia' ? (
            <MultimediaSection detail={detail} locale={i18n.language} />
          ) : null}
        </View>
      </Animated.ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { paddingHorizontal: spacing.md, paddingBottom: spacing.lg },
  hero: { marginTop: spacing.md, marginBottom: spacing.md },
  heroTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  sticky: {
    paddingVertical: spacing.sm,
    gap: spacing.xs,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  section: { marginTop: spacing.md },
  state: { flex: 1, padding: spacing.md },
});
