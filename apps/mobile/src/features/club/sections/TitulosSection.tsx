import { useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { Pressable } from '@/components/Pressable';
import { useTranslation } from 'react-i18next';
import { Card } from '@/components/Screen';
import { EmptyState } from '@/components/StateViews';
import { ConfidenceBadge, SectionHeader } from '@/components/club/Editorial';
import { useTitles } from '@/data/queries';
import type { ClubT } from '@/data/schemas';
import { formatDate, titleTotal } from '@/features/club/logic';
import {
  EMPTY_TITLE_FILTERS,
  activeFilterCount,
  decadesOf,
  filterEditions,
  shelfGroups,
  type TitleFilters,
} from '@/features/club/titles/filters';
import { TitlesFilterSheet } from '@/features/club/titles/TitlesFilterSheet';
import { TrophyShelf } from '@/features/club/titles/TrophyShelf';
import { minTouch, radius, spacing, text, typography } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

const DEPOR_NAME = /deportivo/i;

export function TitulosSection({ club }: { club: ClubT }) {
  const { t, i18n } = useTranslation();
  const { colors } = useTheme();
  const query = useTitles();
  const params = useLocalSearchParams<{ competition?: string; year?: string }>();
  const paramCompetition = typeof params.competition === 'string' ? params.competition : null;
  const paramYear = typeof params.year === 'string' ? Number(params.year) : null;
  const [filters, setFilters] = useState<TitleFilters>(() => ({
    ...EMPTY_TITLE_FILTERS,
    competition: paramCompetition,
  }));
  const [filtersOpen, setFiltersOpen] = useState(false);

  const total = titleTotal(club.titles);
  const editions = query.data?.editions ?? [];
  const competitions = [...new Set(editions.map((edition) => edition.competition))].sort((a, b) =>
    a.localeCompare(b),
  );
  const decades = decadesOf(editions);
  const visibleEditions = filterEditions(editions, filters)
    .slice()
    .sort((a, b) => {
      if (paramYear !== null && Number.isFinite(paramYear)) {
        const aTarget = a.year === paramYear && a.competition === paramCompetition;
        const bTarget = b.year === paramYear && b.competition === paramCompetition;
        if (aTarget !== bTarget) return aTarget ? -1 : 1;
      }
      return b.year - a.year;
    });
  const groups = editions.length
    ? shelfGroups(filterEditions(editions, filters))
    : club.titles.map((title) => ({
        competition: title.competition,
        years: [...title.years].sort((a, b) => b - a),
      }));
  const activeFilters = activeFilterCount(filters);

  if (club.titles.length === 0 && !editions.length)
    return <EmptyState message={t('club.titulos.empty')} />;

  return (
    <View style={{ gap: spacing.md }}>
      <Card>
        <SectionHeader
          title={t('club.titulos.title')}
          subtitle={t('club.titulos.editorialSubtitle')}
          icon="trophy-outline"
        />
        <Text style={{ color: colors.text, ...text.bodyLarge }}>
          {t('club.titulos.total', {
            total,
            competitions: club.titles.length,
          })}
        </Text>
      </Card>

      {editions.length ? (
        <Pressable
          testID="titles-filter-button"
          accessibilityRole="button"
          accessibilityState={{ expanded: filtersOpen }}
          accessibilityLabel={
            activeFilters
              ? t('club.titulos.filtersActive', { active: activeFilters })
              : t('club.titulos.filters')
          }
          onPress={() => setFiltersOpen(true)}
          style={[
            styles.filterButton,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <Ionicons name="options-outline" size={20} color={colors.primary} />
          <Text
            style={{
              color: colors.text,
              ...text.body,
              fontWeight: '700',
              flexShrink: 1,
              minWidth: 0,
            }}
          >
            {activeFilters
              ? t('club.titulos.filtersActive', { active: activeFilters })
              : t('club.titulos.filters')}
          </Text>
        </Pressable>
      ) : null}

      <TrophyShelf groups={groups} />

      {query.isError ? (
        <Text accessibilityRole="alert" style={{ color: colors.textMuted }}>
          {t('data.error')}
        </Text>
      ) : null}

      {editions.length && visibleEditions.length === 0 ? (
        <Text style={{ color: colors.textMuted, ...text.body }}>{t('club.titulos.noResults')}</Text>
      ) : null}

      {visibleEditions.map((edition) => {
        const match = edition.finalMatch;
        const rival =
          match?.home && DEPOR_NAME.test(match.home)
            ? match.away
            : match?.away && DEPOR_NAME.test(match.away)
              ? match.home
              : null;
        const score =
          match?.homeGoals != null && match?.awayGoals != null
            ? `${match.homeGoals}–${match.awayGoals}`
            : null;
        const locale = i18n.language;
        const slug = edition.detailSlug;
        const date = match?.date ? formatDate(match.date, locale) : null;
        const cardBody = (
          <>
            <View style={styles.editionHeader} testID="title-edition-header">
              <Text
                testID="title-edition-year"
                style={[styles.editionYear, { color: colors.primary }]}
              >
                {edition.year}
              </Text>
              <Text
                testID="title-edition-competition"
                style={[styles.editionCompetition, { color: colors.text }]}
              >
                {edition.competition}
              </Text>
              <ConfidenceBadge status={edition.status} block />
            </View>
            {rival ? (
              <Text
                style={{ color: colors.text, fontFamily: typography.headline, ...text.subtitle }}
              >
                {t('club.titulos.finalAgainst', { rival })}
              </Text>
            ) : null}
            {score ? (
              <Text
                accessibilityLabel={t('club.titulos.score', { score })}
                style={{ color: colors.primary, ...text.display, fontWeight: '900' }}
              >
                {score}
              </Text>
            ) : null}
            {date ? <Text style={{ color: colors.textMuted }}>{date}</Text> : null}
            {slug ? (
              <View style={styles.openRow}>
                <Text style={{ color: colors.primary, ...text.body, fontWeight: '700' }}>
                  {t('club.titulos.openDetail')}
                </Text>
                <Ionicons name="chevron-forward" size={18} color={colors.primary} />
              </View>
            ) : null}
          </>
        );

        const key = `${edition.competition}-${edition.year}`;
        return slug ? (
          <Card key={key}>
            <Pressable
              accessibilityHint={t('club.titulos.openDetail')}
              accessibilityLabel={`${edition.competition} ${edition.year}: ${t('club.titulos.openDetail')}`}
              accessibilityRole="link"
              onPress={() => router.push({ pathname: '/club/titulo/[slug]', params: { slug } })}
              style={styles.editionPress}
              testID="title-edition-link"
            >
              {cardBody}
            </Pressable>
          </Card>
        ) : (
          <Card key={key}>
            <View testID="title-edition-pending" style={styles.editionPress}>
              {cardBody}
            </View>
          </Card>
        );
      })}

      {editions.length ? (
        <TitlesFilterSheet
          visible={filtersOpen}
          onClose={() => setFiltersOpen(false)}
          competitions={competitions}
          decades={decades}
          filters={filters}
          onChange={setFilters}
          onClear={() => setFilters(EMPTY_TITLE_FILTERS)}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  filterButton: {
    minHeight: minTouch,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: radius.pill,
    borderWidth: StyleSheet.hairlineWidth,
  },
  editionHeader: {
    width: '100%',
    alignItems: 'flex-start',
    gap: spacing.xs,
  },
  editionYear: {
    ...text.body,
    fontWeight: '800',
    alignSelf: 'flex-start',
  },
  editionPress: {
    minHeight: minTouch,
    gap: spacing.xs,
  },
  openRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    minHeight: minTouch,
  },
  editionCompetition: {
    ...text.subtitle,
    fontWeight: '800',
    alignSelf: 'stretch',
    minWidth: 0,
    flexShrink: 1,
  },
});
