import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useMemo, useRef, useState, type ComponentRef } from 'react';
import { Animated, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Pressable } from '@/components/Pressable';
import { EmptyState, ErrorState, LoadingState } from '@/components/StateViews';
import { TeamCrest } from '@/components/TeamCrest';
import { ConfidenceBadge, MediaCredit, SectionHeader } from '@/components/club/Editorial';
import { DetailSheet } from '@/components/design/DetailSheet';
import { HorizontalCarousel, PhotoImage, StatPill } from '@/components/ui';
import { useRivalries } from '@/data/queries';
import type {
  ClubT,
  HeadToHeadMeetingT,
  RivalryDetailT,
  RivalryMeetingT,
  RivalryMomentT,
  RivalryPlayerT,
  TopScorerT,
} from '@/data/schemas';
import { formatDate } from '@/features/club/logic';
import { RivalryVideo } from '@/features/club/rivalries/RivalryVideo';
import {
  DEPOR_CREST_URL,
  darkenHex,
  decadeBars,
  goalDifference,
  initials,
  lastFiveMeetings,
  matchTitle,
  resultPercentages,
  rivalryGradient,
  shortTeamName,
  sortRivalries,
  type DecadeBar,
} from '@/features/club/rivalries/logic';
import {
  imageTokens,
  minTouch,
  radius,
  rivalryTokens,
  spacing,
  text,
  typography,
} from '@/theme/tokens';
import { useReducedMotion } from '@/theme/useReducedMotion';
import { useTheme } from '@/theme/useTheme';
import { openExternal } from '@/utils/openExternal';
import { SectionTitle } from './ui';

const HERO_MIN_HEIGHT = 430;

export function RivalidadesSection({ club }: { club: ClubT }) {
  const { t, i18n } = useTranslation();
  const { colors } = useTheme();
  const query = useRivalries();
  const reduceMotion = useReducedMotion();
  const [selected, setSelected] = useState<string | null>(null);
  const [detail, setDetail] = useState<RivalryMeetingT | null>(null);
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const scrollY = useMemo(() => new Animated.Value(0), []);
  const fade = useMemo(() => new Animated.Value(1), []);
  const slide = useMemo(() => new Animated.Value(0), []);

  const sorted = useMemo(() => sortRivalries(query.data?.rivalries ?? []), [query.data]);
  const active = sorted.find((item) => item.rival === selected) ?? sorted[0] ?? null;
  const activeKey = active?.rival ?? '';

  useEffect(() => {
    if (!activeKey || reduceMotion) {
      fade.setValue(1);
      slide.setValue(0);
      return;
    }
    fade.setValue(0);
    slide.setValue(10);
    Animated.parallel([
      Animated.timing(fade, { toValue: 1, duration: 260, useNativeDriver: true }),
      Animated.timing(slide, { toValue: 0, duration: 260, useNativeDriver: true }),
    ]).start();
  }, [activeKey, fade, reduceMotion, slide]);

  const onScroll = useMemo(
    () =>
      Animated.event([{ nativeEvent: { contentOffset: { y: scrollY } } }], {
        useNativeDriver: true,
      }),
    [scrollY],
  );

  const parallax = useMemo(
    () =>
      reduceMotion
        ? null
        : {
            transform: [
              {
                translateY: scrollY.interpolate({
                  inputRange: [0, HERO_MIN_HEIGHT],
                  outputRange: [0, 92],
                  extrapolate: 'clamp' as const,
                }),
              },
              { scale: 1.16 },
            ],
          },
    [reduceMotion, scrollY],
  );

  const selectRival = (rival: string) => {
    setSelected(rival);
    scrollRef.current?.scrollTo({ y: 0, animated: !reduceMotion });
  };

  if (query.isPending) {
    return (
      <View style={styles.state}>
        <LoadingState />
      </View>
    );
  }

  if (query.isError && !query.data) {
    return (
      <View style={styles.state}>
        <ErrorState onRetry={() => void query.refetch()} />
      </View>
    );
  }

  if (sorted.length === 0) {
    return (
      <ScrollView
        contentContainerStyle={styles.fallbackContent}
        style={{ flex: 1, backgroundColor: colors.background }}
      >
        {club.rivalries.length === 0 ? (
          <EmptyState message={t('club.rivalidades.empty')} />
        ) : (
          <>
            <SectionTitle>{t('club.sections.rivalidades.title')}</SectionTitle>
            {club.rivalries.map((rivalry) => (
              <View
                key={rivalry.rival}
                style={[
                  styles.fallbackCard,
                  { backgroundColor: colors.surface, borderColor: colors.border },
                ]}
              >
                <Text style={{ color: colors.text, ...text.subtitle, fontWeight: '800' }}>
                  {rivalry.rival}
                </Text>
                {rivalry.description ? (
                  <Text style={{ color: colors.textMuted, ...text.body }}>
                    {rivalry.description}
                  </Text>
                ) : null}
                {rivalry.sinceYear ? (
                  <Text style={{ color: colors.textMuted, ...text.caption }}>
                    {t('club.rivalidades.sinceYear', { year: rivalry.sinceYear })}
                  </Text>
                ) : null}
              </View>
            ))}
          </>
        )}
      </ScrollView>
    );
  }

  return (
    <>
      <Animated.ScrollView
        ref={scrollRef}
        contentContainerStyle={styles.content}
        onScroll={reduceMotion ? undefined : onScroll}
        scrollEventThrottle={16}
        stickyHeaderIndices={[0]}
        style={{ flex: 1, backgroundColor: colors.background }}
        testID="rivalidades-scroll"
      >
        <RivalPicker active={active?.rival ?? ''} onSelect={selectRival} rivalries={sorted} />
        <Animated.View style={{ opacity: fade, transform: [{ translateY: slide }] }}>
          {active ? (
            <>
              {query.isError ? (
                <View style={styles.inlineError}>
                  <ErrorState onRetry={() => void query.refetch()} />
                </View>
              ) : null}
              <RivalryHero parallax={parallax} rivalry={active} />
              <BalanceBlock rivalry={active} />
              <ProtagonistasBlock rivalry={active} />
              <MomentosBlock rivalry={active} />
              <LastFiveBlock rivalry={active} />
              <IconicMatchesBlock onOpen={setDetail} rivalry={active} />
              <DecadeBlock rivalry={active} />
              <TopScorersBlock rivalry={active} />
              <FactsBlock rivalry={active} />
              <SourcesFooter
                locale={i18n.language}
                updatedAt={query.data?.updatedAt ?? null}
                rivalry={active}
              />
            </>
          ) : null}
        </Animated.View>
      </Animated.ScrollView>
      <MatchSheet match={detail} onClose={() => setDetail(null)} rivalry={active} />
    </>
  );
}

function RivalPicker({
  rivalries,
  active,
  onSelect,
}: {
  rivalries: RivalryDetailT[];
  active: string;
  onSelect: (rival: string) => void;
}) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  return (
    <View
      style={[
        styles.pickerBar,
        { backgroundColor: colors.background, borderBottomColor: colors.border },
      ]}
    >
      <ScrollView
        accessibilityLabel={t('club.rivalidades.selectRivalA11y')}
        contentContainerStyle={styles.pickerContent}
        horizontal
        showsHorizontalScrollIndicator={false}
      >
        {rivalries.map((rivalry) => {
          const selected = rivalry.rival === active;
          const name = rivalry.team?.name ?? rivalry.rival;
          const short = rivalry.team?.shortName ?? rivalry.rival;
          return (
            <Pressable
              key={rivalry.rival}
              accessibilityLabel={t('club.rivalidades.selectRival', { rival: short })}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              onPress={() => onSelect(rivalry.rival)}
              style={[
                styles.pickerItem,
                {
                  backgroundColor: selected ? colors.surface : 'transparent',
                  borderColor: selected ? colors.primary : 'transparent',
                },
              ]}
            >
              <TeamCrest
                size={38}
                team={{ name, tla: initials(short), crestUrl: rivalry.team?.crestUrl ?? null }}
              />
              <Text
                numberOfLines={1}
                style={{
                  color: selected ? colors.text : colors.textMuted,
                  ...text.caption,
                  fontWeight: selected ? '800' : '600',
                  maxWidth: 88,
                }}
              >
                {short}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

function CrestPlate({
  name,
  short,
  crestUrl,
}: {
  name: string;
  short: string;
  crestUrl: string | null;
}) {
  return (
    <View style={styles.crestPlate}>
      <TeamCrest size={64} team={{ name, tla: initials(short), crestUrl }} />
      <Text numberOfLines={1} style={styles.crestPlateLabel}>
        {short}
      </Text>
    </View>
  );
}

function RivalryHero({
  rivalry,
  parallax,
}: {
  rivalry: RivalryDetailT;
  parallax: {
    transform: ({ translateY: Animated.AnimatedInterpolation<number> } | { scale: number })[];
  } | null;
}) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const { width } = useWindowDimensions();
  const [imageFailed, setImageFailed] = useState(false);
  const head = rivalry.headToHead;
  // La foto de cabecera es explícita; si falta, cae a la primera foto verificada
  // de la galería para no romper el diseño de cartel.
  const hero =
    rivalry.heroImage ??
    rivalry.media.find((item) => item.kind === 'photo' && item.status === 'verified') ??
    null;
  const photo = hero;
  const image = imageFailed ? null : (photo?.url ?? null);
  const gradient = rivalryGradient(rivalry, colors.poster.stops);
  const short = rivalry.team?.shortName ?? rivalry.rival;
  const tier =
    rivalry.tier === 'derbi' ? t('club.rivalidades.derby') : t('club.rivalidades.historical');
  const chips = [
    head ? t('club.rivalidades.officialMatches', { count: head.played }) : null,
    rivalry.sinceYear ? t('club.rivalidades.sinceYear', { year: rivalry.sinceYear }) : null,
  ].filter((chip): chip is string => Boolean(chip));

  return (
    <View style={[styles.hero, { minHeight: HERO_MIN_HEIGHT, width }]}>
      <Animated.View style={[StyleSheet.absoluteFill, parallax]}>
        <View style={[StyleSheet.absoluteFill, { backgroundColor: gradient[1] }]} />
        {image ? (
          <Image
            accessibilityLabel={photo?.caption ?? undefined}
            contentFit="cover"
            onError={() => setImageFailed(true)}
            source={{ uri: image }}
            style={[StyleSheet.absoluteFill, { opacity: 0.55 }]}
          />
        ) : null}
        <LinearGradient
          colors={[`${darkenHex(gradient[0], 0.15)}AA`, gradient[1], rivalryTokens.deep]}
          style={StyleSheet.absoluteFill}
        />
      </Animated.View>
      {image && photo ? <MediaCredit media={photo} /> : null}
      <View style={styles.heroCopy}>
        <View style={styles.heroTag}>
          <Text style={styles.heroTagText}>{tier}</Text>
        </View>
        <View style={styles.crestsRow}>
          <CrestPlate name="RC Deportivo" short="Dépor" crestUrl={DEPOR_CREST_URL} />
          <Text accessibilityElementsHidden style={styles.vs}>
            VS
          </Text>
          <CrestPlate
            crestUrl={rivalry.team?.crestUrl ?? null}
            name={rivalry.team?.name ?? rivalry.rival}
            short={short}
          />
        </View>
        <Text accessibilityRole="header" style={styles.heroTitle}>
          {short}
        </Text>
        {rivalry.description ? (
          <Text numberOfLines={3} style={styles.heroDescription}>
            {rivalry.description}
          </Text>
        ) : null}
        {chips.length > 0 ? (
          <View style={styles.heroChips}>
            {chips.map((chip) => (
              <View key={chip} style={styles.heroChip}>
                <Text style={styles.heroChipText}>{chip}</Text>
              </View>
            ))}
          </View>
        ) : null}
      </View>
    </View>
  );
}

function BalanceBlock({ rivalry }: { rivalry: RivalryDetailT }) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const head = rivalry.headToHead;
  if (!head) return null;
  const percentages = resultPercentages(head);
  const diff = goalDifference(head);
  const label = t('club.rivalidades.resultBarA11y', {
    won: head.won,
    drawn: head.drawn,
    lost: head.lost,
  });
  return (
    <View style={styles.section}>
      <SectionHeader title={t('club.rivalidades.balanceTitle')} icon="stats-chart-outline" />
      <View style={styles.statPills}>
        <StatPill
          accessibilityLabel={t('club.rivalidades.playedA11y', { count: head.played })}
          icon="calendar-outline"
          label={t('club.rivalidades.played')}
          value={head.played}
        />
        <StatPill
          accessibilityLabel={t('club.rivalidades.wonA11y', { count: head.won })}
          icon="trophy-outline"
          label={t('club.rivalidades.pillWon')}
          tone="accent"
          value={head.won}
        />
        <StatPill
          accessibilityLabel={t('club.rivalidades.drawnA11y', { count: head.drawn })}
          icon="remove-outline"
          label={t('club.rivalidades.pillDrawn')}
          value={head.drawn}
        />
        <StatPill
          accessibilityLabel={t('club.rivalidades.lostA11y', { count: head.lost })}
          icon="close-outline"
          label={t('club.rivalidades.pillLost')}
          value={head.lost}
        />
      </View>
      <View
        accessibilityLabel={label}
        accessibilityRole="image"
        style={[styles.resultBar, { backgroundColor: colors.border }]}
      >
        {percentages.won > 0 ? (
          <View style={{ width: `${percentages.won}%`, backgroundColor: colors.win }} />
        ) : null}
        {percentages.drawn > 0 ? (
          <View style={{ width: `${percentages.drawn}%`, backgroundColor: colors.draw }} />
        ) : null}
        {percentages.lost > 0 ? (
          <View style={{ width: `${percentages.lost}%`, backgroundColor: colors.loss }} />
        ) : null}
      </View>
      <View style={styles.legend}>
        <Legend color={colors.win} label={t('club.rivalidades.won')} value={head.won} />
        <Legend color={colors.draw} label={t('club.rivalidades.drawn')} value={head.drawn} />
        <Legend color={colors.loss} label={t('club.rivalidades.lost')} value={head.lost} />
      </View>
      <Text style={{ color: colors.text, ...text.bodyLarge }}>
        {t('club.rivalidades.goalsSummary', {
          for: head.goalsFor,
          against: head.goalsAgainst,
          diff: `${diff > 0 ? '+' : ''}${diff}`,
        })}
      </Text>
      <Pressable
        accessibilityLabel={t('club.rivalidades.openHeadToHead')}
        accessibilityRole="link"
        onPress={() => void openExternal(head.sourceUrl)}
        style={[styles.sourceLink, { borderColor: colors.border }]}
      >
        <Ionicons name="open-outline" size={18} color={colors.primary} />
        <Text style={{ color: colors.primary, ...text.body, fontWeight: '700' }}>
          {t('club.rivalidades.openHeadToHead')}
        </Text>
      </Pressable>
    </View>
  );
}

function Legend({ color, label, value }: { color: string; label: string; value?: number }) {
  const { colors } = useTheme();
  return (
    <View style={styles.legendItem}>
      <View style={[styles.legendDot, { backgroundColor: color }]} />
      <Text style={{ color: colors.textMuted, ...text.caption }}>
        {value === undefined ? label : `${label} · ${value}`}
      </Text>
    </View>
  );
}

function DecadeBlock({ rivalry }: { rivalry: RivalryDetailT }) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const bars = decadeBars(rivalry.headToHead);
  if (bars.length === 0) return null;
  return (
    <View style={styles.section}>
      <SectionHeader
        icon="bar-chart-outline"
        subtitle={t('club.rivalidades.decadesHint')}
        title={t('club.rivalidades.decadesTitle')}
      />
      <View style={{ gap: spacing.sm }}>
        {bars.map((bar) => (
          <DecadeRow bar={bar} key={bar.decade} />
        ))}
      </View>
      <View style={styles.legend}>
        <Legend color={colors.win} label={t('club.rivalidades.won')} value={0} />
        <Legend color={colors.draw} label={t('club.rivalidades.drawn')} value={0} />
        <Legend color={colors.loss} label={t('club.rivalidades.lost')} />
      </View>
    </View>
  );
}

function DecadeRow({ bar }: { bar: DecadeBar }) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const label = t('club.rivalidades.decadeA11y', {
    decade: bar.decade,
    played: bar.played,
    won: bar.won,
    drawn: bar.drawn,
    lost: bar.lost,
  });
  return (
    <View accessible accessibilityLabel={label} style={styles.decadeRow}>
      <Text style={{ color: colors.textMuted, ...text.caption, width: 40 }}>{bar.decade}</Text>
      <View style={[styles.decadeTrack, { backgroundColor: colors.border }]}>
        <View
          style={[
            styles.decadeBar,
            {
              width: `${Math.max(bar.width, 6)}%`,
              flexDirection: 'row',
            },
          ]}
        >
          {bar.won > 0 ? (
            <View
              style={{
                flex: bar.won,
                backgroundColor: colors.win,
              }}
            />
          ) : null}
          {bar.drawn > 0 ? (
            <View
              style={{
                flex: bar.drawn,
                backgroundColor: colors.draw,
              }}
            />
          ) : null}
          {bar.lost > 0 ? (
            <View
              style={{
                flex: bar.lost,
                backgroundColor: colors.loss,
              }}
            />
          ) : null}
        </View>
      </View>
      <Text style={{ color: colors.text, ...text.caption, fontWeight: '700', width: 26 }}>
        {bar.played}
      </Text>
    </View>
  );
}

function IconicMatchesBlock({
  rivalry,
  onOpen,
}: {
  rivalry: RivalryDetailT;
  onOpen: (match: RivalryMeetingT) => void;
}) {
  const { t } = useTranslation();
  if (rivalry.iconicMatches.length === 0) return null;
  return (
    <View style={styles.section}>
      <SectionHeader
        icon="star-outline"
        subtitle={t('club.rivalidades.matchesHint')}
        title={t('club.rivalidades.matchesTitle')}
      />
      <ScrollView
        contentContainerStyle={styles.horizontal}
        horizontal
        showsHorizontalScrollIndicator={false}
      >
        {rivalry.iconicMatches.map((match) => (
          <MatchCard
            key={`${match.date}-${match.home}-${match.away}`}
            match={match}
            onPress={() => onOpen(match)}
          />
        ))}
      </ScrollView>
    </View>
  );
}

function MatchCard({ match, onPress }: { match: RivalryMeetingT; onPress: () => void }) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const result = deporResult(match);
  const year = match.date.slice(0, 4);
  return (
    <Pressable
      accessibilityLabel={t('club.rivalidades.matchOpen', { match: matchTitle(match) })}
      accessibilityRole="button"
      onPress={onPress}
      style={[styles.matchCard, { backgroundColor: colors.surface, borderColor: colors.border }]}
    >
      <View style={styles.matchTop}>
        <Text style={{ color: colors.textMuted, ...text.caption, fontWeight: '700' }}>{year}</Text>
        <ResultPill result={result} />
      </View>
      <Text style={{ color: colors.text, ...text.heading, fontWeight: '900' }}>
        {match.homeGoals}–{match.awayGoals}
      </Text>
      <Text numberOfLines={1} style={{ color: colors.text, ...text.body, fontWeight: '700' }}>
        {shortTeamName(match.home, null)} · {shortTeamName(match.away, null)}
      </Text>
      <Text numberOfLines={1} style={{ color: colors.textMuted, ...text.caption }}>
        {[match.competition, match.round].filter(Boolean).join(' · ')}
      </Text>
      {match.note ? (
        <Text numberOfLines={3} style={{ color: colors.text, ...text.caption, lineHeight: 18 }}>
          {match.note}
        </Text>
      ) : null}
    </Pressable>
  );
}

function ResultPill({ result, compact = false }: { result: 'W' | 'D' | 'L'; compact?: boolean }) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const tone =
    result === 'W'
      ? {
          background: colors.poster.outcome.winBackground,
          text: colors.poster.outcome.winText,
        }
      : result === 'D'
        ? {
            background: colors.poster.outcome.drawBackground,
            text: colors.poster.outcome.drawText,
          }
        : {
            background: colors.poster.outcome.lossBackground,
            text: colors.poster.outcome.lossText,
          };
  const label =
    result === 'W'
      ? t('club.rivalidades.wonShort')
      : result === 'D'
        ? t('club.rivalidades.drawnShort')
        : t('club.rivalidades.lostShort');
  return (
    <View
      accessibilityLabel={
        result === 'W'
          ? t('club.rivalidades.won')
          : result === 'D'
            ? t('club.rivalidades.drawn')
            : t('club.rivalidades.lost')
      }
      style={[
        styles.resultPill,
        compact && styles.resultPillCompact,
        { backgroundColor: tone.background },
      ]}
    >
      <Text style={{ color: tone.text, ...text.caption, fontWeight: '900' }}>{label}</Text>
    </View>
  );
}

function LastFiveBlock({ rivalry }: { rivalry: RivalryDetailT }) {
  const { t, i18n } = useTranslation();
  const { colors } = useTheme();
  const meetings = lastFiveMeetings(rivalry.headToHead);
  if (meetings.length === 0) return null;
  return (
    <View style={styles.section}>
      <SectionHeader
        icon="time-outline"
        subtitle={t('club.rivalidades.lastFiveHint')}
        title={t('club.rivalidades.lastFiveTitle')}
      />
      <ScrollView
        accessibilityLabel={t('club.rivalidades.lastFiveA11y')}
        contentContainerStyle={styles.horizontal}
        horizontal
        showsHorizontalScrollIndicator={false}
      >
        {meetings.map((meeting) => (
          <LastFiveCard
            key={`${meeting.date}-${meeting.home}`}
            locale={i18n.language}
            meeting={meeting}
            rivalCrest={rivalry.team?.crestUrl ?? null}
          />
        ))}
      </ScrollView>
      <Text style={{ color: colors.textMuted, ...text.caption }}>
        {t('club.rivalidades.lastFiveSource', {
          source: rivalry.headToHead?.source ?? t('club.rivalidades.sourceName'),
        })}
      </Text>
    </View>
  );
}

function LastFiveCard({
  meeting,
  locale,
  rivalCrest,
}: {
  meeting: HeadToHeadMeetingT;
  locale: string;
  rivalCrest: string | null;
}) {
  const { colors } = useTheme();
  const date = formatDate(meeting.date, locale) ?? meeting.date;
  const homeCrest = /deportivo/i.test(meeting.home) ? DEPOR_CREST_URL : rivalCrest;
  const awayCrest = /deportivo/i.test(meeting.away) ? DEPOR_CREST_URL : rivalCrest;
  return (
    <View
      accessible
      accessibilityLabel={`${date}: ${meeting.home} ${meeting.homeGoals}–${meeting.awayGoals} ${meeting.away}`}
      style={[styles.lastFiveCard, { backgroundColor: colors.surface, borderColor: colors.border }]}
      testID="rivalry-last-five-card"
    >
      <View style={styles.matchTop}>
        <Text style={{ color: colors.textMuted, ...text.caption, fontWeight: '700' }}>
          {meeting.date.slice(0, 4)}
        </Text>
        <ResultPill compact result={meeting.deporResult} />
      </View>
      <View style={styles.lastFiveTeams}>
        <TeamCrest
          size={26}
          team={{
            name: meeting.home,
            tla: initials(shortTeamName(meeting.home, null)),
            crestUrl: homeCrest,
          }}
        />
        <Text style={{ color: colors.text, ...text.title, fontWeight: '900' }}>
          {meeting.homeGoals}–{meeting.awayGoals}
        </Text>
        <TeamCrest
          size={26}
          team={{
            name: meeting.away,
            tla: initials(shortTeamName(meeting.away, null)),
            crestUrl: awayCrest,
          }}
        />
      </View>
      <Text numberOfLines={1} style={{ color: colors.textMuted, ...text.caption }}>
        {shortTeamName(meeting.home, null)} · {shortTeamName(meeting.away, null)}
      </Text>
    </View>
  );
}

function TopScorersBlock({ rivalry }: { rivalry: RivalryDetailT }) {
  const { t } = useTranslation();
  if (rivalry.topScorers.length === 0) return null;
  const pending = rivalry.topScorers.find((scorer) => scorer.status !== 'verified');
  return (
    <View style={styles.section}>
      <SectionHeader
        icon="football-outline"
        subtitle={t('club.rivalidades.scorersHint')}
        title={t('club.rivalidades.scorersTitle')}
      />
      {pending ? (
        <ConfidenceBadge label={t('club.rivalidades.scorersConfidence')} status={pending.status} />
      ) : null}
      <View style={{ gap: spacing.sm }}>
        {rivalry.topScorers.map((scorer, index) => (
          <ScorerRow index={index} key={`${scorer.player}-${index}`} scorer={scorer} />
        ))}
      </View>
    </View>
  );
}

function ScorerRow({ scorer, index }: { scorer: TopScorerT; index: number }) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const url = scorer.provenance.url;
  const content = (
    <>
      <Text style={{ color: colors.textMuted, ...text.title, fontWeight: '900', width: 28 }}>
        {index + 1}
      </Text>
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text style={{ color: colors.text, ...text.bodyLarge, fontWeight: '700' }}>
          {scorer.player}
        </Text>
        {scorer.note && scorer.note !== scorer.player ? (
          <Text numberOfLines={1} style={{ color: colors.textMuted, ...text.caption }}>
            {scorer.note}
          </Text>
        ) : null}
      </View>
      <View
        style={[styles.goalPill, { backgroundColor: colors.surface, borderColor: colors.border }]}
      >
        <Text style={{ color: colors.primary, ...text.subtitle, fontWeight: '900' }}>
          {scorer.goals}
        </Text>
        <Text style={{ color: colors.textMuted, ...text.caption }}>
          {t('club.rivalidades.goalShort')}
        </Text>
      </View>
    </>
  );
  if (!url) {
    return <View style={[styles.scorerRow, { borderColor: colors.border }]}>{content}</View>;
  }
  return (
    <Pressable
      accessibilityLabel={t('club.rivalidades.openScorer', { player: scorer.player })}
      accessibilityRole="link"
      onPress={() => void openExternal(url)}
      style={[styles.scorerRow, { borderColor: colors.border }]}
    >
      {content}
      <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
    </Pressable>
  );
}

function ProtagonistasBlock({ rivalry }: { rivalry: RivalryDetailT }) {
  const { t } = useTranslation();
  if (rivalry.players.length === 0) return null;
  return (
    <View style={styles.section}>
      <SectionHeader
        icon="people-outline"
        subtitle={t('club.rivalidades.protagonistsHint')}
        title={t('club.rivalidades.protagonistsTitle')}
      />
      <HorizontalCarousel
        accessibilityLabel={t('club.rivalidades.protagonistsA11y')}
        data={rivalry.players}
        itemWidth={168}
        keyExtractor={(player, index) => `${player.name}-${index}`}
        renderItem={(player) => <PlayerCard player={player} />}
      />
    </View>
  );
}

function PlayerCard({ player }: { player: RivalryPlayerT }) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const meta = [player.club, player.era].filter(Boolean).join(' · ');
  const fallback = (
    <View
      style={[styles.playerFallback, { backgroundColor: `${colors.primary}1A` }]}
      testID="rivalry-player-fallback"
    >
      <Text style={{ color: colors.primary, ...text.title, fontWeight: '900' }}>
        {initials(player.name)}
      </Text>
    </View>
  );
  return (
    <View
      accessibilityLabel={t('club.rivalidades.playerA11y', {
        name: player.name,
        meta: meta || t('club.rivalidades.protagonistsTitle'),
      })}
      accessible
      style={[styles.playerCard, { backgroundColor: colors.surface, borderColor: colors.border }]}
      testID="rivalry-player-card"
    >
      <PhotoImage
        accessibilityLabel={player.name}
        fallback={fallback}
        rounded={0}
        style={styles.playerPhoto}
        testID={`rivalry-player-photo-${player.name}`}
        uri={player.photo?.url ?? player.photoUrl}
      />
      <View style={styles.playerCopy}>
        <Text
          numberOfLines={2}
          style={{ color: colors.text, ...text.bodyLarge, fontWeight: '800' }}
        >
          {player.name}
        </Text>
        {meta ? (
          <Text numberOfLines={1} style={{ color: colors.textMuted, ...text.caption }}>
            {meta}
          </Text>
        ) : null}
        {player.note ? (
          <Text numberOfLines={2} style={{ color: colors.textMuted, ...text.caption }}>
            {player.note}
          </Text>
        ) : null}
      </View>
    </View>
  );
}

function FactsBlock({ rivalry }: { rivalry: RivalryDetailT }) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  if (rivalry.facts.length === 0) return null;
  return (
    <View style={styles.section}>
      <SectionHeader
        icon="bulb-outline"
        subtitle={t('club.rivalidades.factsHint')}
        title={t('club.rivalidades.factsTitle')}
      />
      <View style={{ gap: spacing.sm }}>
        {rivalry.facts.map((fact, index) => (
          <View
            key={`${fact.text}-${index}`}
            style={[
              styles.factCard,
              { backgroundColor: colors.paper.background, borderColor: colors.paper.border },
            ]}
          >
            <Text style={{ color: colors.paper.accent, ...text.heading, fontWeight: '900' }}>
              “
            </Text>
            <Text style={{ color: colors.paper.text, ...text.bodyLarge }}>{fact.text}</Text>
            {fact.provenance.url ? (
              <Pressable
                accessibilityLabel={t('club.rivalidades.factSource', {
                  source: fact.provenance.source,
                })}
                accessibilityRole="link"
                onPress={() => void openExternal(fact.provenance.url!)}
                style={styles.factSource}
              >
                <Text style={{ color: colors.paper.accent, ...text.caption, fontWeight: '700' }}>
                  {t('club.rivalidades.factSource', { source: fact.provenance.source })}
                </Text>
              </Pressable>
            ) : null}
          </View>
        ))}
      </View>
    </View>
  );
}

function MomentosBlock({ rivalry }: { rivalry: RivalryDetailT }) {
  const { t } = useTranslation();
  const moments = rivalry.moments.filter((moment) => moment.media.url);
  if (moments.length === 0) return null;
  return (
    <View style={styles.section}>
      <SectionHeader
        icon="images-outline"
        subtitle={t('club.rivalidades.momentsHint')}
        title={t('club.rivalidades.momentsTitle')}
      />
      <HorizontalCarousel
        accessibilityLabel={t('club.rivalidades.momentsA11y')}
        data={moments}
        itemWidth={260}
        keyExtractor={(moment, index) => `${moment.media.url}-${index}`}
        renderItem={(moment) => <MomentCard moment={moment} />}
      />
    </View>
  );
}

function MomentCard({ moment }: { moment: RivalryMomentT }) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const media = moment.media;
  const caption = moment.caption ?? media.caption ?? media.title ?? '';
  const isVideo = media.kind === 'video';

  if (isVideo) {
    return (
      <View
        style={[styles.momentCard, { backgroundColor: colors.surface, borderColor: colors.border }]}
        testID="rivalry-moment-video"
      >
        <View style={styles.momentVideo}>
          <RivalryVideo gradient={colors.poster.stops} title={caption} video={media} />
        </View>
      </View>
    );
  }

  const isPaper = media.kind === 'document' || media.kind === 'newspaper';
  return (
    <View
      style={[styles.momentCard, { backgroundColor: colors.surface, borderColor: colors.border }]}
      testID={`rivalry-moment-${media.kind}`}
    >
      <PhotoImage
        accessibilityLabel={caption || undefined}
        contentFit={isPaper ? 'contain' : 'cover'}
        fallback={
          <View style={[styles.momentFallback, { backgroundColor: colors.border }]}>
            <Ionicons color={colors.textMuted} name="image-outline" size={28} />
          </View>
        }
        rounded={0}
        style={styles.momentImage}
        uri={media.url}
      />
      <View style={styles.momentCopy}>
        <View style={[styles.momentKind, { backgroundColor: `${colors.primary}1A` }]}>
          <Text style={{ color: colors.primary, ...text.caption, fontWeight: '800' }}>
            {t(`club.rivalidades.momentKinds.${media.kind}`)}
          </Text>
        </View>
        {caption ? (
          <Text numberOfLines={2} style={{ color: colors.text, ...text.body, fontWeight: '700' }}>
            {caption}
          </Text>
        ) : null}
      </View>
    </View>
  );
}

function SourcesFooter({
  rivalry,
  updatedAt,
  locale,
}: {
  rivalry: RivalryDetailT;
  updatedAt: string | null;
  locale: string;
}) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  // El balance y la procedencia pueden apuntar a la misma ficha de BDFutbol.
  // Sin deduplicar, React recibe dos hijos con la misma `key` y la pantalla
  // lanza el error de claves duplicadas.
  const sources = [
    ...new Map(
      [
        rivalry.provenance.url
          ? { label: rivalry.provenance.source, url: rivalry.provenance.url }
          : null,
        rivalry.headToHead?.sourceUrl
          ? { label: t('club.rivalidades.sourceName'), url: rivalry.headToHead.sourceUrl }
          : null,
      ]
        .filter((source): source is { label: string; url: string } => Boolean(source))
        .map((source) => [source.url, source] as const),
    ).values(),
  ];
  const updated = formatDate(updatedAt, locale);
  return (
    <View style={[styles.footer, { borderTopColor: colors.border }]}>
      {updated ? (
        <Text style={{ color: colors.textMuted, ...text.caption }}>
          {t('club.rivalidades.updated', { date: updated })}
        </Text>
      ) : null}
      {sources.map((source) => (
        <Pressable
          accessibilityLabel={t('club.rivalidades.openSource', { source: source.label })}
          accessibilityRole="link"
          key={source.url}
          onPress={() => void openExternal(source.url)}
          style={styles.footerLink}
        >
          <Ionicons name="open-outline" size={16} color={colors.primary} />
          <Text style={{ color: colors.primary, ...text.caption, fontWeight: '700' }}>
            {source.label}
          </Text>
        </Pressable>
      ))}
      <Text style={{ color: colors.textMuted, ...text.caption }}>
        {t('club.rivalidades.nonOfficial')}
      </Text>
      <Text style={{ color: colors.textMuted, ...text.caption }}>
        {t('club.rivalidades.licenseNote')}
      </Text>
    </View>
  );
}

function MatchSheet({
  match,
  rivalry,
  onClose,
}: {
  match: RivalryMeetingT | null;
  rivalry: RivalryDetailT | null;
  onClose: () => void;
}) {
  const { t, i18n } = useTranslation();
  const { colors } = useTheme();
  if (!match || !rivalry) return null;
  const gradient = rivalryGradient(rivalry, colors.poster.stops);
  const video = match.video;
  return (
    <DetailSheet
      onClose={onClose}
      testID="rivalry-match-sheet"
      title={t('club.rivalidades.matchSheetTitle')}
      visible
    >
      <Text style={{ color: colors.textMuted, ...text.caption }}>
        {[match.competition, match.round].filter(Boolean).join(' · ')}
      </Text>
      <Text style={{ color: colors.text, ...text.subtitle, fontWeight: '700' }}>
        {formatDate(match.date, i18n.language) ?? match.date}
      </Text>
      <View style={styles.sheetScore}>
        <Text style={{ color: colors.text, ...text.bodyLarge, fontWeight: '700', flex: 1 }}>
          {match.home}
        </Text>
        <Text style={{ color: colors.primary, ...text.display, fontWeight: '900' }}>
          {match.homeGoals}–{match.awayGoals}
        </Text>
        <Text
          style={{
            color: colors.text,
            ...text.bodyLarge,
            fontWeight: '700',
            flex: 1,
            textAlign: 'right',
          }}
        >
          {match.away}
        </Text>
      </View>
      <ResultPill result={deporResult(match)} />
      {match.note ? (
        <Text style={{ color: colors.text, ...text.bodyLarge }}>{match.note}</Text>
      ) : null}
      {match.venue ? (
        <Text style={{ color: colors.textMuted, ...text.body }}>{match.venue}</Text>
      ) : null}
      {match.sourceUrl ? (
        <Pressable
          accessibilityRole="link"
          onPress={() => void openExternal(match.sourceUrl!)}
          style={[styles.sourceLink, { borderColor: colors.border }]}
        >
          <Ionicons name="open-outline" size={18} color={colors.primary} />
          <Text style={{ color: colors.primary, ...text.body, fontWeight: '700' }}>
            {t('club.rivalidades.matchSource')}
          </Text>
        </Pressable>
      ) : null}
      {video ? <RivalryVideo gradient={gradient} title={matchTitle(match)} video={video} /> : null}
      <ConfidenceBadge label={t('club.rivalidades.matchConfidence')} status={match.status} />
    </DetailSheet>
  );
}

function deporResult(match: RivalryMeetingT): 'W' | 'D' | 'L' {
  const deporHome = /deportivo/i.test(match.home);
  const deporGoals = deporHome ? match.homeGoals : match.awayGoals;
  const rivalGoals = deporHome ? match.awayGoals : match.homeGoals;
  if (deporGoals > rivalGoals) return 'W';
  if (deporGoals < rivalGoals) return 'L';
  return 'D';
}

const styles = StyleSheet.create({
  state: { padding: spacing.md },
  content: { paddingBottom: spacing.xl },
  fallbackContent: { padding: spacing.md, gap: spacing.md },
  fallbackCard: {
    gap: spacing.xs,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
  },
  pickerBar: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    paddingVertical: spacing.xs,
  },
  pickerContent: {
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
  },
  pickerItem: {
    minHeight: 58,
    minWidth: 68,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.sm,
    borderRadius: radius.md,
    borderWidth: 1,
  },
  hero: {
    overflow: 'hidden',
    justifyContent: 'flex-end',
  },
  heroCopy: {
    padding: spacing.lg,
    gap: spacing.sm,
  },
  heroTag: {
    alignSelf: 'flex-start',
    borderRadius: radius.pill,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    backgroundColor: imageTokens.veil,
  },
  heroTagText: { color: imageTokens.text, ...text.caption, fontWeight: '800' },
  crestsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
    marginTop: spacing.sm,
  },
  crestPlate: {
    alignItems: 'center',
    gap: spacing.xs,
    backgroundColor: rivalryTokens.crestPlate,
    borderRadius: radius.md,
    padding: spacing.sm,
    minWidth: 92,
  },
  crestPlateLabel: {
    color: rivalryTokens.crestPlateText,
    ...text.caption,
    fontWeight: '800',
    maxWidth: 84,
  },
  vs: {
    color: imageTokens.muted,
    ...text.subtitle,
    fontWeight: '900',
    letterSpacing: 1,
  },
  heroTitle: {
    color: imageTokens.text,
    fontFamily: typography.display,
    ...text.hero,
  },
  heroDescription: {
    color: imageTokens.muted,
    ...text.bodyLarge,
  },
  heroChips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  heroChip: {
    borderRadius: radius.pill,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    backgroundColor: imageTokens.scrim,
  },
  heroChipText: { color: imageTokens.text, ...text.caption, fontWeight: '700' },
  section: { paddingHorizontal: spacing.md, paddingTop: spacing.lg, gap: spacing.sm },
  statPills: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  resultBar: {
    flexDirection: 'row',
    height: 12,
    borderRadius: radius.pill,
    overflow: 'hidden',
    marginTop: spacing.xs,
  },
  legend: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  legendDot: { width: 10, height: 10, borderRadius: 5 },
  sourceLink: {
    minHeight: minTouch,
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
    borderRadius: radius.pill,
    borderWidth: StyleSheet.hairlineWidth,
    marginTop: spacing.xs,
  },
  decadeRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, minHeight: 28 },
  decadeTrack: { flex: 1, height: 14, borderRadius: radius.pill, overflow: 'hidden' },
  decadeBar: { height: 14, borderRadius: radius.pill, overflow: 'hidden' },
  horizontal: { gap: spacing.sm, paddingRight: spacing.md },
  matchCard: {
    width: 252,
    minHeight: 190,
    gap: spacing.xs,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
  },
  matchTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  resultPill: {
    alignSelf: 'flex-start',
    borderRadius: radius.pill,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
  },
  resultPillCompact: { paddingHorizontal: spacing.xs, minWidth: 24, alignItems: 'center' },
  lastFiveCard: {
    width: 164,
    minHeight: 128,
    gap: spacing.xs,
    padding: spacing.sm,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
  },
  lastFiveTeams: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.xs,
  },
  scorerRow: {
    minHeight: minTouch,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  goalPill: {
    minWidth: 52,
    alignItems: 'center',
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
  },
  playerCard: {
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  playerPhoto: { width: '100%', height: 188 },
  playerFallback: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  playerCopy: { gap: spacing.xs, padding: spacing.sm },
  momentCard: {
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  momentImage: { width: '100%', height: 172 },
  momentVideo: { padding: spacing.sm },
  momentFallback: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  momentCopy: { gap: spacing.xs, padding: spacing.sm },
  momentKind: {
    alignSelf: 'flex-start',
    borderRadius: radius.pill,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
  },
  factCard: {
    gap: spacing.xs,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
  },
  factSource: { minHeight: minTouch, justifyContent: 'center', alignSelf: 'flex-start' },
  footer: {
    marginTop: spacing.lg,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.md,
    gap: spacing.xs,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  footerLink: {
    minHeight: minTouch,
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  inlineError: { padding: spacing.md },
  sheetScore: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
});
