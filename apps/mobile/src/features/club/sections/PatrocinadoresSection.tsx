import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useMemo, useState } from 'react';
import { StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { Pressable } from '@/components/Pressable';
import { useTranslation } from 'react-i18next';
import { DetailSheet } from '@/components/design/DetailSheet';
import { Timeline } from '@/components/club/Editorial';
import { Card } from '@/components/Screen';
import { EmptyState } from '@/components/StateViews';
import { SHOW_SPONSOR_LOGOS } from '@/config';
import type { ClubT, SponsorRoleT, SponsorT } from '@/data/schemas';
import { radius, spacing, sponsorPlate, text } from '@/theme/tokens';
import { useReducedMotion } from '@/theme/useReducedMotion';
import { useTheme } from '@/theme/useTheme';
import { openExternal } from '@/utils/openExternal';
import { InfoRow, SectionTitle } from './ui';

type SponsorEntry = {
  name: string;
  role: SponsorRoleT;
  detail: SponsorT | null;
};

function keyFor(name: string): string {
  return name.trim().toLocaleLowerCase();
}

function monogramFor(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return '?';
  if (words.length === 1) {
    return Array.from(words[0]!).slice(0, 2).join('').toLocaleUpperCase();
  }
  return words
    .slice(0, 2)
    .map((word) => Array.from(word)[0] ?? '')
    .join('')
    .toLocaleUpperCase();
}

function tenureFor(
  detail: SponsorT,
  present: string,
  until: (year: number) => string,
): string | null {
  if (detail.sinceYear && detail.untilYear) return `${detail.sinceYear}–${detail.untilYear}`;
  if (detail.sinceYear) return `${detail.sinceYear}–${present}`;
  if (detail.untilYear) return until(detail.untilYear);
  return null;
}

function SponsorCard({
  entry,
  width,
  expanded,
  reduceMotion,
  onPress,
}: {
  entry: SponsorEntry;
  width: string;
  expanded: boolean;
  reduceMotion: boolean;
  onPress: () => void;
}) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const [logoFailed, setLogoFailed] = useState(false);
  const detail = entry.detail;
  const logo = detail?.logo ?? null;
  const showLogo =
    SHOW_SPONSOR_LOGOS &&
    detail?.status === 'verified' &&
    logo?.status === 'verified' &&
    Boolean(logo.url) &&
    !logoFailed;
  const roleLabel = t(`club.patrocinadores.roles.${entry.role}`);
  const chip =
    entry.role === 'principal'
      ? t('club.patrocinadores.chip.principal')
      : entry.role === 'technical'
        ? t('club.patrocinadores.chip.technical')
        : null;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t('club.patrocinadores.openDetails', {
        name: entry.name,
        role: roleLabel,
      })}
      accessibilityHint={t('club.patrocinadores.openDetailsHint')}
      accessibilityState={{ expanded }}
      onPress={onPress}
      style={({ pressed }) => [styles.card, { width }, pressed && { opacity: 0.82 }]}
    >
      <View
        style={[
          styles.plate,
          { backgroundColor: sponsorPlate.background, borderColor: sponsorPlate.border },
        ]}
      >
        {chip ? (
          <View style={[styles.chip, { backgroundColor: colors.primary }]}>
            <Text
              numberOfLines={1}
              style={{ color: colors.onPrimary, ...text.caption, fontWeight: '800' }}
            >
              {chip}
            </Text>
          </View>
        ) : null}
        {showLogo && logo ? (
          <View
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            style={styles.logoBox}
          >
            <Image
              cachePolicy="memory-disk"
              contentFit="contain"
              onError={() => setLogoFailed(true)}
              source={{ uri: logo.url }}
              style={styles.logo}
              transition={reduceMotion ? 0 : 160}
            />
          </View>
        ) : (
          <Text
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            style={[styles.monogram, { color: sponsorPlate.text }]}
          >
            {monogramFor(entry.name)}
          </Text>
        )}
        <Text numberOfLines={2} style={[styles.name, { color: sponsorPlate.text }]}>
          {entry.name}
        </Text>
      </View>
    </Pressable>
  );
}

function LinkButton({ label, url }: { label: string; url: string }) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={label}
      onPress={() => void openExternal(url)}
      style={[styles.link, { borderColor: colors.border }]}
    >
      <Ionicons name="open-outline" size={18} color={colors.primary} />
      <Text style={{ color: colors.primary, flex: 1, ...text.bodyLarge, fontWeight: '700' }}>
        {label}
      </Text>
      <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
    </Pressable>
  );
}

function SponsorDetail({ entry }: { entry: SponsorEntry }) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const detail = entry.detail;
  const roleLabel = t(`club.patrocinadores.roles.${entry.role}`);
  const tenure = detail
    ? tenureFor(detail, t('club.present'), (year) => t('club.patrocinadores.until', { year }))
    : null;

  return (
    <View style={styles.detail}>
      <View style={styles.detailChips}>
        <View
          style={[
            styles.detailChip,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <Text style={{ color: colors.text, ...text.body, fontWeight: '700' }}>{roleLabel}</Text>
        </View>
        {detail && detail.status !== 'verified' ? (
          <View
            style={[
              styles.detailChip,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <Text style={{ color: colors.textMuted, ...text.body }}>
              {t('club.status.pending_verification')}
            </Text>
          </View>
        ) : null}
      </View>

      <InfoRow label={t('club.patrocinadores.category')} value={detail?.category ?? null} />
      <InfoRow label={t('club.patrocinadores.tenure')} value={tenure} />
      {detail?.note ? <InfoRow label={t('club.patrocinadores.note')} value={detail.note} /> : null}

      {detail?.logo?.credit ? (
        <Text style={{ color: colors.textMuted, ...text.caption }}>
          {t('club.patrocinadores.logoCredit', { credit: detail.logo.credit })}
        </Text>
      ) : null}
      {detail?.verifiedAt ? (
        <Text style={{ color: colors.textMuted, ...text.caption }}>
          {t('club.patrocinadores.verifiedAt', { date: detail.verifiedAt })}
        </Text>
      ) : null}

      {detail?.url ? (
        <LinkButton
          label={t('club.patrocinadores.openSite', { name: entry.name })}
          url={detail.url}
        />
      ) : null}
      {detail?.sourceUrl ? (
        <LinkButton label={t('club.openSource')} url={detail.sourceUrl} />
      ) : null}

      {!detail ? (
        <Text style={{ color: colors.textMuted, ...text.body }}>
          {t('club.patrocinadores.noDetails')}
        </Text>
      ) : null}
    </View>
  );
}

export function PatrocinadoresSection({ club }: { club: ClubT }) {
  const { t } = useTranslation();
  const { width, fontScale } = useWindowDimensions();
  const reduceMotion = useReducedMotion();
  const sponsors = club.sponsors;
  const [selectedKey, setSelectedKey] = useState<string | null>(null);

  const entries = useMemo(() => {
    if (!sponsors) return [];
    const byName = new Map(sponsors.details.map((detail) => [keyFor(detail.name), detail]));
    const seen = new Set<string>();
    const result: SponsorEntry[] = [];

    for (const detail of sponsors.details) {
      const key = keyFor(detail.name);
      if (!key || seen.has(key)) continue;
      seen.add(key);
      result.push({ name: detail.name, role: detail.role, detail });
    }

    const legacy: { role: SponsorRoleT; names: string[] }[] = [
      { role: 'principal', names: sponsors.principal ? [sponsors.principal] : [] },
      { role: 'technical', names: sponsors.technical ? [sponsors.technical] : [] },
      { role: 'official', names: sponsors.official },
      { role: 'collaborator', names: sponsors.collaborators },
    ];
    for (const group of legacy) {
      for (const name of group.names) {
        const key = keyFor(name);
        if (!key || seen.has(key)) continue;
        seen.add(key);
        result.push({ name, role: group.role, detail: byName.get(key) ?? null });
      }
    }

    return result;
  }, [sponsors]);

  if (!sponsors) return <EmptyState message={t('club.patrocinadores.empty')} />;

  const verifiedDetails = sponsors.details.filter((sponsor) => sponsor.status === 'verified');
  const timelineEntries = verifiedDetails
    .filter((sponsor) => sponsor.sinceYear !== null || sponsor.untilYear !== null)
    .map((sponsor) => {
      const year = tenureFor(
        sponsor,
        t('club.present'),
        (untilYear) => t('club.patrocinadores.until', { year: untilYear }),
      );
      const role = t(`club.patrocinadores.roles.${sponsor.role}`);
      const detail = [role, sponsor.category, sponsor.note].filter(Boolean).join(' · ');
      return { year: year ?? '', title: sponsor.name, detail };
    });

  if (entries.length === 0 && timelineEntries.length === 0) {
    return <EmptyState message={t('club.patrocinadores.empty')} />;
  }

  // A 2× de escala el nombre y el chip no caben con holgura en dos columnas.
  const oneColumn = fontScale >= 2 || width < 360;
  const cardWidth = oneColumn ? '100%' : '48.5%';
  const selected = selectedKey
    ? (entries.find((entry) => keyFor(entry.name) === selectedKey) ?? null)
    : null;

  return (
    <View style={{ gap: spacing.md }}>
      {entries.length > 0 ? (
        <Card>
          <SectionTitle>{t('club.patrocinadores.title')}</SectionTitle>
          <View style={styles.grid}>
            {entries.map((entry) => {
              const key = keyFor(entry.name);
              return (
                <SponsorCard
                  key={key}
                  entry={entry}
                  width={cardWidth}
                  expanded={selectedKey === key}
                  reduceMotion={reduceMotion}
                  onPress={() => setSelectedKey(key)}
                />
              );
            })}
          </View>
        </Card>
      ) : null}

      {timelineEntries.length > 0 ? (
        <Card>
          <SectionTitle>{t('club.patrocinadores.timeline')}</SectionTitle>
          <Timeline entries={timelineEntries} />
        </Card>
      ) : null}

      {selected ? (
        <DetailSheet
          onClose={() => setSelectedKey(null)}
          testID="sponsor-detail-sheet"
          title={selected.name}
          visible
        >
          <SponsorDetail entry={selected} />
        </DetailSheet>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: spacing.sm,
  },
  card: { flexGrow: 0, flexShrink: 0 },
  plate: {
    aspectRatio: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
    padding: spacing.sm,
  },
  chip: {
    position: 'absolute',
    top: spacing.xs,
    left: spacing.xs,
    maxWidth: '88%',
    borderRadius: radius.pill,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
  },
  logoBox: {
    width: '78%',
    height: '42%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  logo: { width: '100%', height: '100%' },
  monogram: { ...text.heading, fontWeight: '800' },
  name: {
    position: 'absolute',
    left: spacing.sm,
    right: spacing.sm,
    bottom: spacing.sm,
    textAlign: 'center',
    ...text.caption,
    fontWeight: '700',
  },
  detail: { gap: spacing.md },
  detailChips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  detailChip: {
    borderRadius: radius.pill,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
  },
  link: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderRadius: radius.sm,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.sm,
  },
});
