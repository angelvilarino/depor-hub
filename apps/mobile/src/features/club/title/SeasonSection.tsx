import { StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { PaperCard, SectionHeader } from '@/components/design/DesignSystem';
import type { TitleDetailT, TitleSeasonSummaryT } from '@/data/schemas';
import { radius, spacing, text, typography } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';
import { ProvenanceLine, SourceLink } from './parts';

/** Temporada del título: clasificación, totales y plantilla si está publicada. */
export function SeasonSection({ detail }: { detail: TitleDetailT }) {
  const summary = detail.seasonSummary;
  if (!summary) return null;
  return <SeasonCard summary={summary} />;
}

function SeasonCard({ summary }: { summary: TitleSeasonSummaryT }) {
  const { t } = useTranslation();
  const { colors } = useTheme();

  const figures: { key: string; label: string; value: number | null }[] = [
    { key: 'position', label: t('titleDetail.position'), value: summary.position },
    { key: 'points', label: t('titleDetail.points'), value: summary.points },
    { key: 'played', label: t('titleDetail.played'), value: summary.played },
    { key: 'won', label: t('titleDetail.won'), value: summary.won },
    { key: 'drawn', label: t('titleDetail.drawn'), value: summary.drawn },
    { key: 'lost', label: t('titleDetail.lost'), value: summary.lost },
    { key: 'goalsFor', label: t('titleDetail.goalsFor'), value: summary.goalsFor },
    { key: 'goalsAgainst', label: t('titleDetail.goalsAgainst'), value: summary.goalsAgainst },
  ];
  const present = figures.filter((figure) => figure.value !== null);

  return (
    <PaperCard>
      <SectionHeader
        icon="calendar-outline"
        title={t('titleDetail.seasonStats')}
        subtitle={summary.season ?? undefined}
      />

      {present.length > 0 ? (
        <View style={styles.grid}>
          {present.map((figure) => (
            <View key={figure.key} style={[styles.cell, { borderColor: colors.paper.border }]}>
              <Text
                adjustsFontSizeToFit
                maxFontSizeMultiplier={typography.displayMaxFontSizeMultiplier}
                numberOfLines={1}
                style={{
                  color: colors.paper.accent,
                  fontFamily: typography.numeric,
                  ...text.heading,
                }}
              >
                {figure.value}
              </Text>
              <Text style={{ color: colors.paper.muted, ...text.caption }}>{figure.label}</Text>
            </View>
          ))}
        </View>
      ) : null}

      {summary.coach ? (
        <Text style={{ color: colors.paper.text, ...text.body }}>
          {t('titleDetail.coachValue', { coach: summary.coach })}
        </Text>
      ) : null}

      {summary.topScorer ? (
        <View style={{ gap: spacing.xs }}>
          <Text style={{ color: colors.paper.muted, ...text.caption, fontWeight: '700' }}>
            {t('titleDetail.topScorer')}
          </Text>
          <Text style={{ color: colors.paper.text, ...text.body }}>
            {summary.topScorerGoals !== null
              ? t('titleDetail.topScorerValue', {
                  name: summary.topScorer,
                  goals: summary.topScorerGoals,
                })
              : summary.topScorer}
          </Text>
        </View>
      ) : null}

      {summary.squad.length > 0 ? (
        <View style={{ gap: spacing.xs }}>
          <Text style={{ color: colors.paper.muted, ...text.caption, fontWeight: '800' }}>
            {t('titleDetail.squad')}
          </Text>
          {summary.squad.map((member) => (
            <Text key={member.name} style={{ color: colors.paper.text, ...text.body }}>
              {member.role ? `${member.name} · ${member.role}` : member.name}
            </Text>
          ))}
        </View>
      ) : null}

      {summary.provenance ? <ProvenanceLine provenance={summary.provenance} /> : null}
      <SourceLink url={summary.sourceUrl} />
    </PaperCard>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  cell: {
    flexBasis: '30%',
    flexGrow: 1,
    minHeight: 56,
    justifyContent: 'center',
    gap: spacing.xs,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radius.sm,
    padding: spacing.sm,
  },
});
