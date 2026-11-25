import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { Pressable } from '@/components/Pressable';
import { useTranslation } from 'react-i18next';
import { CoachPortrait } from '@/components/CoachPortrait';
import { DetailLink } from '@/components/design/DetailLink';
import { DetailSheet } from '@/components/design/DetailSheet';
import { Card } from '@/components/Screen';
import { EmptyState, LoadingState } from '@/components/StateViews';
import { SHOW_BOARD_PHOTOS } from '@/config';
import { useSquad } from '@/data/queries';
import type { BoardMemberT, ClubT, MediaRefT } from '@/data/schemas';
import { initials } from '@/features/squad/logic';
import { gridColumns } from '@/features/club/layout';
import { radius, spacing, text } from '@/theme/tokens';
import { useReducedMotion } from '@/theme/useReducedMotion';
import { useTheme } from '@/theme/useTheme';
import { Bullets, InfoRow, MutedText, SectionTitle } from './ui';

function keyFor(name: string): string {
  return name.trim().toLocaleLowerCase();
}

function BoardAvatar({
  name,
  photo,
  status,
  size,
  reduceMotion,
}: {
  name: string;
  photo: MediaRefT | null;
  status: string;
  size: number;
  reduceMotion: boolean;
}) {
  const { colors } = useTheme();
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const url = photo?.url ?? null;
  const showPhoto =
    SHOW_BOARD_PHOTOS &&
    status === 'verified' &&
    photo?.status === 'verified' &&
    Boolean(url) &&
    failedUrl !== url;

  if (!showPhoto || !url) {
    return (
      <View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={[
          styles.avatar,
          { width: size, height: size, borderRadius: size / 2, backgroundColor: colors.primary },
        ]}
      >
        <Text
          style={{
            color: colors.onPrimary,
            fontSize: Math.max(text.body.fontSize, Math.round(size * 0.32)),
            fontWeight: '800',
          }}
        >
          {initials(name)}
        </Text>
      </View>
    );
  }

  return (
    <Image
      accessible
      accessibilityLabel={name}
      cachePolicy="memory-disk"
      contentFit="cover"
      contentPosition="top"
      onError={() => setFailedUrl(url)}
      recyclingKey={`board-${url}-${size}`}
      source={{ uri: url }}
      style={{ width: size, height: size, borderRadius: size / 2 }}
      transition={reduceMotion ? 0 : 160}
    />
  );
}

function MoreInfo({ label }: { label: string }) {
  const { colors } = useTheme();
  return (
    <View style={styles.moreRow}>
      <Text style={{ color: colors.primary, ...text.caption, fontWeight: '700' }}>{label}</Text>
      <Ionicons name="chevron-forward" size={16} color={colors.primary} />
    </View>
  );
}

function MemberCard({
  member,
  width,
  expanded,
  reduceMotion,
  onPress,
}: {
  member: BoardMemberT;
  width: string;
  expanded: boolean;
  reduceMotion: boolean;
  onPress: () => void;
}) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const role = member.role ?? t('club.junta.member');

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t('club.junta.openDetails', { name: member.name, role })}
      accessibilityHint={t('club.junta.openDetailsHint')}
      accessibilityState={{ expanded }}
      onPress={onPress}
      style={({ pressed }) => [
        styles.memberCard,
        { width, backgroundColor: colors.surface, borderColor: colors.border },
        pressed && { opacity: 0.82 },
      ]}
    >
      <BoardAvatar
        name={member.name}
        photo={member.photo}
        status={member.status}
        size={72}
        reduceMotion={reduceMotion}
      />
      <Text numberOfLines={3} style={[styles.memberName, { color: colors.text }]}>
        {member.name}
      </Text>
      <Text style={[styles.memberRole, { color: colors.textMuted }]}>{role}</Text>
      {member.since ? (
        <Text style={[styles.memberSince, { color: colors.textMuted }]}>
          {t('club.junta.since', { date: member.since })}
        </Text>
      ) : null}
      <MoreInfo label={t('club.junta.moreInfo')} />
    </Pressable>
  );
}

function PresidentCard({
  name,
  role,
  photo,
  status,
  since,
  expanded,
  reduceMotion,
  onPress,
}: {
  name: string;
  role: string;
  photo: MediaRefT | null;
  status: string;
  since: string | null;
  expanded: boolean;
  reduceMotion: boolean;
  onPress?: () => void;
}) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const content = (
    <>
      <BoardAvatar
        name={name}
        photo={photo}
        status={status}
        size={80}
        reduceMotion={reduceMotion}
      />
      <View style={styles.presidentText}>
        <Text style={{ color: colors.textMuted, ...text.body, fontWeight: '600' }}>{role}</Text>
        <Text style={{ color: colors.text, ...text.subtitle, fontWeight: '800' }}>{name}</Text>
        {since ? (
          <Text style={{ color: colors.textMuted, ...text.caption }}>
            {t('club.junta.since', { date: since })}
          </Text>
        ) : null}
        {onPress ? <MoreInfo label={t('club.junta.moreInfo')} /> : null}
      </View>
      {onPress ? <Ionicons name="chevron-forward" size={20} color={colors.textMuted} /> : null}
    </>
  );

  if (!onPress) {
    return (
      <View
        accessible
        accessibilityLabel={`${role}: ${name}`}
        style={[
          styles.presidentCard,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}
      >
        {content}
      </View>
    );
  }

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t('club.junta.openDetails', { name, role })}
      accessibilityHint={t('club.junta.openDetailsHint')}
      accessibilityState={{ expanded }}
      onPress={onPress}
      style={({ pressed }) => [
        styles.presidentCard,
        { backgroundColor: colors.surface, borderColor: colors.border },
        pressed && { opacity: 0.82 },
      ]}
    >
      {content}
    </Pressable>
  );
}

function CoachCard({
  name,
  photoUrl,
  since,
  onPress,
}: {
  name: string;
  photoUrl: string | null;
  since: string | null;
  onPress: () => void;
}) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t('club.junta.openCoach', { name })}
      onPress={onPress}
      style={({ pressed }) => [
        styles.presidentCard,
        { backgroundColor: colors.surface, borderColor: colors.border },
        pressed && { opacity: 0.82 },
      ]}
    >
      <CoachPortrait name={name} photoUrl={photoUrl} size={80} />
      <View style={styles.presidentText}>
        <Text style={{ color: colors.textMuted, ...text.body, fontWeight: '600' }}>
          {t('club.junta.coach')}
        </Text>
        <Text style={{ color: colors.text, ...text.subtitle, fontWeight: '800' }}>{name}</Text>
        {since ? (
          <Text style={{ color: colors.textMuted, ...text.caption }}>
            {t('club.junta.since', { date: since })}
          </Text>
        ) : null}
        <MoreInfo label={t('club.junta.coachProfile')} />
      </View>
      <Ionicons name="chevron-forward" size={20} color={colors.textMuted} />
    </Pressable>
  );
}

function DirectorCard({ name, reduceMotion }: { name: string; reduceMotion: boolean }) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const role = t('club.junta.sportingDirector');
  return (
    <View
      accessible
      accessibilityLabel={`${role}: ${name}`}
      style={[
        styles.presidentCard,
        { backgroundColor: colors.surface, borderColor: colors.border },
      ]}
    >
      <BoardAvatar
        name={name}
        photo={null}
        status="pending_verification"
        size={80}
        reduceMotion={reduceMotion}
      />
      <View style={styles.presidentText}>
        <Text style={{ color: colors.textMuted, ...text.body, fontWeight: '600' }}>{role}</Text>
        <Text style={{ color: colors.text, ...text.subtitle, fontWeight: '800' }}>{name}</Text>
      </View>
    </View>
  );
}

function Connector() {
  const { colors } = useTheme();
  return (
    <View
      accessibilityElementsHidden
      style={[styles.connector, { backgroundColor: colors.border }]}
    />
  );
}

function BoardDetail({ member }: { member: BoardMemberT }) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const reduceMotion = useReducedMotion();
  const role = member.role ?? t('club.junta.member');
  const hasDetails = Boolean(
    member.bio || member.note || member.responsibilities.length || member.sourceUrl,
  );

  return (
    <View style={styles.detail}>
      <View style={styles.detailHeader}>
        <BoardAvatar
          name={member.name}
          photo={member.photo}
          status={member.status}
          size={96}
          reduceMotion={reduceMotion}
        />
        <View style={styles.detailIdentity}>
          <Text style={{ color: colors.textMuted, ...text.body, fontWeight: '600' }}>{role}</Text>
          <Text style={{ color: colors.text, ...text.subtitle, fontWeight: '800' }}>
            {member.name}
          </Text>
          {member.since ? (
            <Text style={{ color: colors.textMuted, ...text.caption }}>
              {t('club.junta.since', { date: member.since })}
            </Text>
          ) : null}
          {member.status !== 'verified' ? (
            <Text style={{ color: colors.textMuted, ...text.caption }}>
              {t('club.status.pending_verification')}
            </Text>
          ) : null}
        </View>
      </View>

      {member.bio ? <InfoRow label={t('club.junta.bio')} value={member.bio} /> : null}
      {member.responsibilities.length > 0 ? (
        <View style={{ gap: spacing.xs }}>
          <Text style={{ color: colors.textMuted, ...text.body, fontWeight: '600' }}>
            {t('club.junta.responsibilities')}
          </Text>
          <Bullets items={member.responsibilities} />
        </View>
      ) : null}
      {member.note ? <InfoRow label={t('club.junta.note')} value={member.note} /> : null}
      {member.sourceUrl ? <DetailLink label={t('club.openSource')} url={member.sourceUrl} /> : null}
      {member.verifiedAt ? (
        <Text style={{ color: colors.textMuted, ...text.caption }}>
          {t('club.junta.verifiedAt', { date: member.verifiedAt })}
        </Text>
      ) : null}
      {!hasDetails ? (
        <Text style={{ color: colors.textMuted, ...text.body }}>{t('club.junta.noDetails')}</Text>
      ) : null}
    </View>
  );
}

export function JuntaSection({ club }: { club: ClubT }) {
  const { t } = useTranslation();
  const { width, fontScale } = useWindowDimensions();
  const { colors } = useTheme();
  const reduceMotion = useReducedMotion();
  const squad = useSquad();
  const coach = squad.data?.coach ?? null;
  const board = club.board;
  const members = board?.members ?? [];
  const presidentProfile = board?.presidentProfile ?? null;
  const presidentName = presidentProfile?.name ?? board?.president ?? null;
  const hasPresident = Boolean(presidentName);
  const hasMembers = members.length > 0;
  const hasDirector = Boolean(board?.sportingDirector);
  const hasCoach = Boolean(coach?.name);
  const [selectedKey, setSelectedKey] = useState<string | null>(null);

  const people = presidentProfile ? [presidentProfile, ...members] : members;
  const selected = selectedKey
    ? (people.find((person) => keyFor(person.name) === selectedKey) ?? null)
    : null;

  if (!hasPresident && !hasMembers && !hasDirector && !hasCoach) {
    return squad.isPending ? <LoadingState /> : <EmptyState message={t('club.junta.empty')} />;
  }

  // A 2× de escala el nombre y el cargo no caben con holgura en dos columnas.
  const columns = gridColumns(fontScale, width);
  const cardWidth = columns === 1 ? '100%' : '48.5%';

  return (
    <>
      <Card>
        <SectionTitle>{t('club.junta.title')}</SectionTitle>
        <View style={styles.orgChart}>
          {presidentName ? (
            <PresidentCard
              name={presidentName}
              role={presidentProfile?.role ?? t('club.junta.president')}
              photo={presidentProfile?.photo ?? null}
              status={presidentProfile?.status ?? 'pending_verification'}
              since={presidentProfile?.since ?? null}
              expanded={selectedKey === keyFor(presidentName)}
              reduceMotion={reduceMotion}
              onPress={presidentProfile ? () => setSelectedKey(keyFor(presidentName)) : undefined}
            />
          ) : null}
          {hasPresident && (hasMembers || hasDirector || hasCoach) ? <Connector /> : null}
          {hasMembers ? (
            <>
              <Text
                accessibilityRole="header"
                style={{ color: colors.textMuted, ...text.body, fontWeight: '700' }}
              >
                {t('club.junta.members')}
              </Text>
              <View style={styles.memberGrid}>
                {members.map((member) => (
                  <MemberCard
                    key={`${member.name}-${member.role ?? ''}`}
                    member={member}
                    width={cardWidth}
                    expanded={selectedKey === keyFor(member.name)}
                    reduceMotion={reduceMotion}
                    onPress={() => setSelectedKey(keyFor(member.name))}
                  />
                ))}
              </View>
            </>
          ) : null}
          {hasMembers && (hasDirector || hasCoach) ? <Connector /> : null}
          {board?.sportingDirector ? (
            <DirectorCard name={board.sportingDirector} reduceMotion={reduceMotion} />
          ) : null}
          {hasDirector && hasCoach ? <Connector /> : null}
          {coach?.name ? (
            <CoachCard
              name={coach.name}
              photoUrl={coach.photoUrl ?? null}
              since={coach.since ?? null}
              onPress={() => router.push('/coach')}
            />
          ) : null}
        </View>
        {board?.note ? <MutedText>{board.note}</MutedText> : null}
      </Card>

      {selected ? (
        <DetailSheet
          onClose={() => setSelectedKey(null)}
          testID="board-detail-sheet"
          title={selected.name}
          visible
        >
          <BoardDetail member={selected} />
        </DetailSheet>
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  orgChart: { gap: spacing.sm },
  connector: { width: 2, height: spacing.md, marginLeft: spacing.lg },
  avatar: { alignItems: 'center', justifyContent: 'center' },
  presidentCard: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    padding: spacing.sm,
  },
  presidentText: { flex: 1, gap: spacing.xs },
  memberGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: spacing.sm,
  },
  memberCard: {
    minHeight: 44,
    alignItems: 'center',
    gap: spacing.xs,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    padding: spacing.sm,
  },
  memberName: { ...text.bodyLarge, fontWeight: '700', textAlign: 'center' },
  memberRole: { ...text.body, textAlign: 'center' },
  memberSince: { ...text.caption, textAlign: 'center' },
  moreRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  detail: { gap: spacing.md },
  detailHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  detailIdentity: { flex: 1, gap: spacing.xs },
});
