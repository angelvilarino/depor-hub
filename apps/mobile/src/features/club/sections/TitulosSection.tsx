import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, Text, View } from 'react-native';
import { Pressable } from '@/components/Pressable';
import { Card } from '@/components/Screen';
import { EmptyState } from '@/components/StateViews';
import { FilterBar, HeroCard, HorizontalCarousel, SectionHeader } from '@/components/ui';
import { useTitles } from '@/data/queries';
import type { ClubT, TitleEditionT } from '@/data/schemas';
import { titleTotal } from '@/features/club/logic';
import {
  TITLE_CATEGORIES,
  categoryOf,
  type TitleCategory,
} from '@/features/club/titles/filters';
import { minTouch, spacing, text, typography } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

const DEPOR_NAME = /deportivo/i;

type ScoreInfo = { score: string | null; aggregate: boolean };

/** Marcador de la final; en eliminatorias a doble partido, el global. */
export function editionScore(edition: TitleEditionT): ScoreInfo {
  const match = edition.finalMatch;
  if (!match) return { score: null, aggregate: false };
  if (match.aggregate) return { score: match.aggregate, aggregate: true };
  if (match.homeGoals !== null && match.awayGoals !== null) {
    return { score: `${match.homeGoals}–${match.awayGoals}`, aggregate: false };
  }
  return { score: null, aggregate: false };
}

/** Rival de la final, sea el Deportivo local o visitante. */
export function editionRival(edition: TitleEditionT): string | null {
  const match = edition.finalMatch;
  if (!match) return null;
  if (match.home && DEPOR_NAME.test(match.home)) return match.away;
  if (match.away && DEPOR_NAME.test(match.away)) return match.home;
  return null;
}

function categoryLabel(category: TitleCategory, t: (key: string) => string) {
  return t(`club.titulos.categories.${category}`);
}

export function TitulosSection({ club }: { club: ClubT }) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const query = useTitles();
  const params = useLocalSearchParams<{ competition?: string; year?: string }>();
  const paramCompetition = typeof params.competition === 'string' ? params.competition : null;
  const initialCategory = paramCompetition ? categoryOf(paramCompetition) : null;
  const [category, setCategory] = useState<TitleCategory | null>(initialCategory);
  const [othersOpen, setOthersOpen] = useState(
    Boolean(paramCompetition && !categoryOf(paramCompetition)),
  );

  const editions = query.data?.editions ?? [];
  const official = editions.filter((edition) => edition.official);
  const others = editions.filter((edition) => !edition.official);
  const filteredOfficial = category
    ? official.filter((edition) => categoryOf(edition.competition) === category)
    : official;
  const totalOfficial =
    official.length ||
    titleTotal(club.titles.filter((title) => categoryOf(title.competition) !== null));

  if (club.titles.length === 0 && editions.length === 0) {
    return <EmptyState message={t('club.titulos.empty')} />;
  }

  const openDetail = (edition: TitleEditionT) => {
    if (!edition.detailSlug) return;
    router.push({ pathname: '/club/titulo/[slug]', params: { slug: edition.detailSlug } });
  };

  return (
    <View style={{ gap: spacing.md }}>
      <Card>
        <SectionHeader
          icon="trophy-outline"
          subtitle={t('club.titulos.editorialSubtitle')}
          title={t('club.titulos.title')}
        />
        <Text
          testID="titles-official-count"
          style={{
            color: colors.primary,
            fontFamily: typography.headline,
            ...text.heading,
          }}
        >
          {t('club.titulos.officialCount', { count: totalOfficial })}
        </Text>
      </Card>

      <FilterBar
        accessibilityLabel={t('club.titulos.filters')}
        allLabel={t('club.titulos.all')}
        clearLabel={t('club.titulos.clearFilters')}
        onChange={(next) => setCategory(next ? (next as TitleCategory) : null)}
        options={TITLE_CATEGORIES.map((value) => ({
          value,
          label: categoryLabel(value, t),
        }))}
        testID="titles-filter-bar"
        showClear={false}
        value={category}
      />

      {filteredOfficial.length > 0 ? (
        <View style={{ gap: spacing.sm }}>
          <SectionHeader
            icon="medal-outline"
            subtitle={t('club.titulos.officialCount', { count: filteredOfficial.length })}
            title={t('club.titulos.officialSection')}
          />
          <HorizontalCarousel
            accessibilityLabel={t('club.titulos.officialCarousel')}
            data={filteredOfficial}
            itemWidth={286}
            keyExtractor={(edition) => edition.slug ?? `${edition.competition}-${edition.year}`}
            renderItem={(edition) => (
              <OfficialHero edition={edition} key={edition.slug} onPress={openDetail} />
            )}
          />
        </View>
      ) : (
        <Text style={{ color: colors.textMuted, ...text.body }}>
          {t('club.titulos.noResults')}
        </Text>
      )}

      {others.length > 0 ? (
        <View style={{ gap: spacing.sm }}>
          <Pressable
            accessibilityLabel={t('club.titulos.others')}
            accessibilityRole="button"
            accessibilityState={{ expanded: othersOpen }}
            onPress={() => setOthersOpen((open) => !open)}
            style={[
              styles.othersToggle,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
            testID="titles-others-toggle"
          >
            <View style={styles.othersCopy}>
              <Text
                style={{
                  color: colors.text,
                  fontFamily: typography.headline,
                  ...text.subtitle,
                }}
              >
                {t('club.titulos.others')}
              </Text>
              <Text style={{ color: colors.textMuted, ...text.caption }}>
                {t('club.titulos.othersCount', { count: others.length })}
              </Text>
            </View>
            <Ionicons
              color={colors.primary}
              name={othersOpen ? 'chevron-up' : 'chevron-down'}
              size={22}
            />
          </Pressable>

          {othersOpen ? (
            <View style={{ gap: spacing.sm }} testID="titles-others-list">
              {others
                .slice()
                .sort((a, b) => b.year - a.year)
                .map((edition) => {
                  const key = edition.slug ?? `${edition.competition}-${edition.year}`;
                  const body = <OtherEdition edition={edition} />;
                  return edition.detailSlug ? (
                    <Pressable
                      accessibilityHint={t('club.titulos.openDetail')}
                      accessibilityLabel={`${edition.competition} ${edition.year}`}
                      accessibilityRole="link"
                      key={key}
                      onPress={() => openDetail(edition)}
                    >
                      {body}
                    </Pressable>
                  ) : (
                    <View key={key}>{body}</View>
                  );
                })}
            </View>
          ) : null}
        </View>
      ) : null}

      {query.isError ? (
        <Text accessibilityRole="alert" style={{ color: colors.textMuted }}>
          {t('data.error')}
        </Text>
      ) : null}
    </View>
  );
}

function OfficialHero({
  edition,
  onPress,
}: {
  edition: TitleEditionT;
  onPress: (edition: TitleEditionT) => void;
}) {
  const { t } = useTranslation();
  const { score, aggregate } = editionScore(edition);
  const rival = editionRival(edition);
  const category = categoryOf(edition.competition);
  const chips: string[] = [];
  if (score) {
    chips.push(
      aggregate ? t('club.titulos.aggregateScore', { score }) : score,
    );
  }
  if (rival) chips.push(t('club.titulos.against', { rival }));

  return (
    <HeroCard
      accessibilityLabel={`${edition.competition} ${edition.year}${
        score ? `: ${score}` : ''
      }`}
      chips={chips}
      height={236}
      image={edition.media.find((media) => media.kind === 'photo')?.url ?? edition.media[0]?.url}
      onPress={edition.detailSlug ? () => onPress(edition) : undefined}
      overline={`${edition.year}${category ? ` · ${categoryLabel(category, t)}` : ''}`}
      subtitle={edition.headline ?? edition.note}
      testID={`title-hero-${edition.slug ?? edition.year}`}
      title={edition.competition}
    />
  );
}

function OtherEdition({ edition }: { edition: TitleEditionT }) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const { score, aggregate } = editionScore(edition);
  return (
    <Card>
      <View style={styles.otherRow}>
        <Text style={[styles.otherYear, { color: colors.primary }]}>{edition.year}</Text>
        <View style={styles.otherCopy}>
          <Text style={{ color: colors.text, ...text.bodyLarge, fontWeight: '700' }}>
            {edition.competition}
          </Text>
          <Text style={{ color: colors.textMuted, ...text.caption }}>
            {[
              edition.season,
              score
                ? aggregate
                  ? t('club.titulos.aggregateScore', { score })
                  : score
                : null,
            ]
              .filter(Boolean)
              .join(' · ')}
          </Text>
        </View>
        {edition.detailSlug ? (
          <Ionicons color={colors.primary} name="chevron-forward" size={20} />
        ) : null}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  othersToggle: {
    minHeight: minTouch,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
  },
  othersCopy: { flex: 1, minWidth: 0, gap: spacing.xs },
  otherRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: minTouch,
  },
  otherYear: { ...text.subtitle, fontFamily: typography.numeric, fontWeight: '800' },
  otherCopy: { flex: 1, minWidth: 0, gap: spacing.xs },
});
