import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { PaperCard, SectionHeader } from '@/components/design/DesignSystem';
import type {
  TitleDetailT,
  TitleEditionT,
  TitleLineupT,
  TitleMatchT,
} from '@/data/schemas';
import { formatDate } from '@/features/club/logic';
import { scoreOf } from '@/features/club/title/logic';
import { minTouch, spacing, text, typography } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';
import { PlayerAvatar, SourceLink } from './parts';

/** Partido(s) de la edición y el once documentado del título. */
export function MatchSection({
  detail,
  edition,
  locale,
}: {
  detail: TitleDetailT;
  edition: TitleEditionT | null;
  locale: string;
}) {
  const multiple = detail.matches.length > 1;

  return (
    <View style={{ gap: spacing.md }}>
      {edition && edition.lineup.length > 0 ? <EditionLineup edition={edition} /> : null}
      {detail.matches.map((match, index) => (
        <MatchCard
          key={`${match.date}-${match.home}-${index}`}
          match={match}
          index={index}
          locale={locale}
          showIndex={multiple}
        />
      ))}
    </View>
  );
}

function EditionLineup({ edition }: { edition: TitleEditionT }) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  return (
    <PaperCard>
      <SectionHeader
        icon="people-outline"
        subtitle={t('titleDetail.starters')}
        title={t('titleDetail.lineup')}
      />
      {edition.coach ? (
        <Text style={{ color: colors.paper.muted, ...text.body }}>
          {t('titleDetail.coachValue', { coach: edition.coach })}
        </Text>
      ) : null}
      <View style={styles.grid}>
        {edition.lineup.map((player, index) => (
          <View
            accessible
            accessibilityLabel={
              player.shirtNumber !== null
                ? `${t('titleDetail.shirtNumber', { number: player.shirtNumber })} · ${player.name}`
                : player.name
            }
            key={`${player.name}-${index}`}
            style={[styles.player, { borderColor: colors.paper.border }]}
          >
            <PlayerAvatar
              name={player.name}
              photoUrl={player.photoUrl ?? player.photo?.url ?? null}
            />
            <View style={styles.playerCopy}>
              <Text
                numberOfLines={1}
                style={{ color: colors.paper.text, ...text.body, fontWeight: '700' }}
              >
                {player.name}
              </Text>
              <Text style={{ color: colors.paper.muted, ...text.caption }}>
                {[player.shirtNumber !== null ? `#${player.shirtNumber}` : null, player.role]
                  .filter(Boolean)
                  .join(' · ')}
              </Text>
            </View>
          </View>
        ))}
      </View>
    </PaperCard>
  );
}

function MatchCard({
  match,
  index,
  locale,
  showIndex,
}: {
  match: TitleMatchT;
  index: number;
  locale: string;
  showIndex: boolean;
}) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const score = scoreOf(match);
  const date = formatDate(match.date, locale);
  const subtitle = [showIndex ? t('titleDetail.matchNumber', { index: index + 1 }) : null, date]
    .filter(Boolean)
    .join(' · ');
  const scoreA11y = score
    ? t('titleDetail.score', {
        home: match.home ?? '',
        homeGoals: match.homeGoals,
        awayGoals: match.awayGoals,
        away: match.away ?? '',
      })
    : [match.home, match.away].filter(Boolean).join(' · ');

  return (
    <PaperCard>
      <SectionHeader
        icon="football-outline"
        title={match.round ?? t('titleDetail.match')}
        subtitle={subtitle || undefined}
      />

      <View accessible accessibilityLabel={scoreA11y} style={styles.scoreboard}>
        <Text style={{ color: colors.paper.text, ...text.bodyLarge, fontWeight: '700', flex: 1 }}>
          {match.home}
        </Text>
        <Text
          style={{
            color: colors.paper.accent,
            fontFamily: typography.numeric,
            ...text.heading,
          }}
        >
          {score ?? '–'}
        </Text>
        <Text
          style={{
            color: colors.paper.text,
            ...text.bodyLarge,
            fontWeight: '700',
            flex: 1,
            textAlign: 'right',
          }}
        >
          {match.away}
        </Text>
      </View>

      {match.venue ? (
        <MetaRow icon="location-outline" text={`${t('titleDetail.venue')}: ${match.venue}`} />
      ) : null}
      {match.referee ? (
        <MetaRow icon="person-outline" text={`${t('titleDetail.referee')}: ${match.referee}`} />
      ) : null}
      {match.competition ? <MetaRow icon="trophy-outline" text={match.competition} /> : null}

      {match.note ? (
        <Text style={{ color: colors.paper.text, ...text.body }}>{match.note}</Text>
      ) : null}

      {match.goalScorers.length > 0 ? (
        <View style={{ gap: spacing.xs }}>
          <Text style={{ color: colors.paper.muted, ...text.caption, fontWeight: '800' }}>
            {t('titleDetail.scorers')}
          </Text>
          {match.goalScorers.map((goal, goalIndex) => (
            <View key={`${goal.player}-${goalIndex}`} style={{ gap: spacing.xs }}>
              <Text style={{ color: colors.paper.text, ...text.body }}>
                {goal.minute !== null
                  ? t('titleDetail.goal', { player: goal.player, minute: goal.minute })
                  : goal.player}
                {goal.goals > 1 ? ` (${goal.goals})` : ''}
              </Text>
              {goal.team ? (
                <Text style={{ color: colors.paper.muted, ...text.caption }}>{goal.team}</Text>
              ) : null}
            </View>
          ))}
        </View>
      ) : null}

      {match.lineups.length > 0 ? (
        <View style={{ gap: spacing.md }}>
          <Text style={{ color: colors.paper.muted, ...text.caption, fontWeight: '800' }}>
            {t('titleDetail.lineups').toLocaleUpperCase(locale)}
          </Text>
          {match.lineups.map((lineup) => (
            <Lineup key={lineup.team} lineup={lineup} />
          ))}
        </View>
      ) : null}

      <SourceLink url={match.sourceUrl} />
    </PaperCard>
  );
}

function Lineup({ lineup }: { lineup: TitleLineupT }) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  if (lineup.starters.length === 0 && lineup.substitutes.length === 0) return null;

  return (
    <View style={[styles.lineup, { borderColor: colors.paper.border }]}>
      <Text style={{ color: colors.paper.text, ...text.bodyLarge, fontWeight: '800' }}>
        {lineup.team}
      </Text>
      {lineup.coach ? (
        <Text style={{ color: colors.paper.muted, ...text.body }}>
          {t('titleDetail.coachValue', { coach: lineup.coach })}
        </Text>
      ) : null}
      {lineup.starters.length > 0 ? (
        <View style={{ gap: spacing.xs }}>
          <Text style={{ color: colors.paper.muted, ...text.caption, fontWeight: '700' }}>
            {t('titleDetail.starters')}
          </Text>
          {lineup.starters.map((player, index) => (
            <PlayerRow
              key={`${player.name}-${index}`}
              name={player.name}
              shirtNumber={player.shirtNumber}
            />
          ))}
        </View>
      ) : null}
      {lineup.substitutes.length > 0 ? (
        <View style={{ gap: spacing.xs }}>
          <Text style={{ color: colors.paper.muted, ...text.caption, fontWeight: '700' }}>
            {t('titleDetail.substitutes')}
          </Text>
          {lineup.substitutes.map((player, index) => (
            <PlayerRow
              key={`${player.name}-${index}`}
              name={player.name}
              shirtNumber={player.shirtNumber}
            />
          ))}
        </View>
      ) : null}
    </View>
  );
}

function PlayerRow({ name, shirtNumber }: { name: string; shirtNumber: number | null }) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  return (
    <Text
      accessibilityLabel={
        shirtNumber !== null
          ? `${t('titleDetail.shirtNumber', { number: shirtNumber })} · ${name}`
          : name
      }
      style={{ color: colors.paper.text, ...text.body }}
    >
      {shirtNumber !== null ? `${shirtNumber} · ` : ''}
      {name}
    </Text>
  );
}

function MetaRow({
  icon,
  text: label,
}: {
  icon: React.ComponentProps<typeof Ionicons>['name'];
  text: string;
}) {
  const { colors } = useTheme();
  return (
    <View style={styles.meta}>
      <Ionicons name={icon} size={16} color={colors.paper.muted} />
      <Text style={{ color: colors.paper.text, ...text.body, flex: 1 }}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  scoreboard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    minHeight: minTouch,
  },
  meta: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, minHeight: 24 },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  player: {
    flexBasis: '45%',
    flexGrow: 1,
    minWidth: 140,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.xs,
    borderBottomWidth: StyleSheet.hairlineWidth,
    minHeight: minTouch,
  },
  playerCopy: { flex: 1, minWidth: 0, gap: spacing.xs },
  lineup: {
    gap: spacing.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: spacing.sm,
  },
});
