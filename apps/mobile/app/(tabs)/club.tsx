import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { Pressable } from '@/components/Pressable';
import { useTranslation } from 'react-i18next';
import { BodyText, Card, Screen } from '@/components/Screen';
import { useClub, useRivalries, useTitles } from '@/data/queries';
import type { ClubT } from '@/data/schemas';
import { ClubGate } from '@/features/club/ClubGate';
import {
  CLUB_SECTIONS,
  currentCrest,
  formatSeats,
  titleTotal,
  type ClubSectionId,
} from '@/features/club/logic';
import { useTheme } from '@/theme/useTheme';
import { spacing, radius, typography, text } from '@/theme/tokens';
import { clubImageUrl } from '@/config';
import { ClubHero } from '@/components/club/ClubHero';
import { ClubStats } from '@/components/club/ClubStats';
import { SectionHeader } from '@/components/club/Editorial';

type IconName = React.ComponentProps<typeof Ionicons>['name'];
function sectionBadge(
  club: ClubT,
  id: ClubSectionId,
  locale: string,
  rivalryCount: number,
): string | null {
  switch (id) {
    case 'himnos':
      return club.anthems.length ? String(club.anthems.length) : null;
    case 'escudo':
      return club.crests.length ? String(club.crests.length) : null;
    case 'equipaciones':
      return club.kits.length ? String(club.kits.length) : null;
    case 'estadio':
      return club.stadium?.capacity ? formatSeats(club.stadium.capacity.total, locale) : null;
    case 'junta':
      return club.board ? String(club.board.members.length + 1) : null;
    case 'patrocinadores':
      return club.sponsors ? String(club.sponsors.official.length) : null;
    case 'titulos':
      return club.titles.length ? String(titleTotal(club.titles)) : null;
    case 'rivalidades':
      return rivalryCount ? String(rivalryCount) : null;
    case 'redes':
      return null;
    default:
      return null;
  }
}

function sectionImage(club: ClubT, id: ClubSectionId): string | null {
  if (id === 'escudo') return clubImageUrl(currentCrest(club.crests)?.image);
  if (id === 'equipaciones') return clubImageUrl(club.kits.at(-1)?.kits[0]?.image);
  return null;
}

export default function ClubScreen() {
  const { t, i18n } = useTranslation();
  const { colors } = useTheme();
  const query = useClub();
  const rivalriesQuery = useRivalries();
  const titlesQuery = useTitles();

  return (
    <Screen onRefresh={() => void query.refetch()} refreshing={query.isRefetching}>
      <ClubGate query={query}>
        {(club) => {
          const identity = club.identity;
          const titlesCount = titlesQuery.data
            ? titlesQuery.data.editions.length
            : titleTotal(club.titles);

          return (
            <>
              <ClubHero club={club} />
              <ClubStats club={club} titlesCount={titlesCount} />
              {identity.motto ? (
                <Card>
                  <Text style={[styles.motto, { color: colors.text }]}>{identity.motto}</Text>
                </Card>
              ) : null}
              <Card>
                <SectionHeader
                  title={t('club.identity')}
                  subtitle={identity.officialName}
                  icon="information-circle-outline"
                />
                <View style={styles.identityGrid}>
                  {identity.colors.length ? (
                    <View style={styles.identityItem}>
                      <Text style={[styles.label, { color: colors.textMuted }]}>
                        {t('club.colors')}
                      </Text>
                      <Text style={[styles.value, { color: colors.text }]}>
                        {identity.colors.join(' · ')}
                      </Text>
                    </View>
                  ) : null}
                  {identity.president ? (
                    <View style={styles.identityItem}>
                      <Text style={[styles.label, { color: colors.textMuted }]}>
                        {t('club.president')}
                      </Text>
                      <Text style={[styles.value, { color: colors.text }]}>
                        {identity.president}
                      </Text>
                    </View>
                  ) : null}
                  {identity.headquarters ? (
                    <View style={styles.identityItem}>
                      <Text style={[styles.label, { color: colors.textMuted }]}>
                        {t('club.headquarters')}
                      </Text>
                      <Text style={[styles.value, { color: colors.text }]}>
                        {identity.headquarters}
                      </Text>
                    </View>
                  ) : null}
                  {identity.nicknames.length ? (
                    <View style={styles.identityItem}>
                      <Text style={[styles.label, { color: colors.textMuted }]}>
                        {t('club.nicknames')}
                      </Text>
                      <View style={styles.nicknameRow}>
                        {identity.nicknames.map((nickname) => (
                          <View
                            key={nickname}
                            style={[
                              styles.nicknameChip,
                              { backgroundColor: colors.background, borderColor: colors.border },
                            ]}
                          >
                            <Text style={[styles.nicknameText, { color: colors.text }]}>
                              {nickname}
                            </Text>
                          </View>
                        ))}
                      </View>
                    </View>
                  ) : null}
                </View>
              </Card>
              {/* D-24: la rejilla de secciones ya no vive dentro de otra tarjeta;
                cada baldosa es una superficie plana sobre el fondo. */}
              <View style={{ gap: spacing.sm }}>
                <SectionHeader
                  title={t('club.explore')}
                  subtitle={t('club.exploreSubtitle')}
                  icon="compass-outline"
                />
                <View style={styles.sectionGrid}>
                  {CLUB_SECTIONS.map((section) => {
                    const badge = sectionBadge(
                      club,
                      section.id,
                      i18n.language,
                      rivalriesQuery.data?.rivalries.length ?? club.rivalries.length,
                    );
                    const image = sectionImage(club, section.id);
                    // D-13: cabecera propia para icono y badge, título a dos líneas
                    // y altura estable para que ninguna baldosa desborde la rejilla.
                    return (
                      <Pressable
                        key={section.id}
                        accessibilityRole="button"
                        accessibilityLabel={t(`club.sections.${section.id}.title`)}
                        onPress={() => router.push(`/club/${section.id}`)}
                        style={[
                          styles.sectionTile,
                          { backgroundColor: colors.surface, borderColor: colors.border },
                        ]}
                      >
                        <View style={styles.tileHead}>
                          <View
                            style={[
                              styles.tileMark,
                              { backgroundColor: colors.background, borderColor: colors.border },
                            ]}
                          >
                            {image ? (
                              <Image
                                source={{ uri: image }}
                                contentFit="contain"
                                style={styles.tileArtwork}
                              />
                            ) : (
                              <Ionicons
                                name={section.icon as IconName}
                                size={22}
                                color={colors.primary}
                              />
                            )}
                          </View>
                          {badge ? (
                            <View style={[styles.tileBadge, { backgroundColor: colors.primary }]}>
                              <Text
                                style={{
                                  color: colors.onPrimary,
                                  ...text.caption,
                                  fontWeight: '800',
                                }}
                              >
                                {badge}
                              </Text>
                            </View>
                          ) : null}
                        </View>
                        <Text
                          numberOfLines={2}
                          maxFontSizeMultiplier={1.2}
                          style={[styles.tileTitle, { color: colors.text }]}
                        >
                          {t(`club.sections.${section.id}.title`)}
                        </Text>
                        <Text
                          numberOfLines={2}
                          maxFontSizeMultiplier={1.2}
                          style={[styles.tileSubtitle, { color: colors.textMuted }]}
                        >
                          {t(`club.sections.${section.id}.subtitle`)}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
              {club.facts.length ? (
                <Card>
                  <SectionHeader title={t('club.facts')} icon="book-outline" />
                  {club.facts.map((fact) => (
                    <BodyText key={fact}>{fact}</BodyText>
                  ))}
                </Card>
              ) : null}
              {identity.contact.email || identity.contact.phone ? (
                <Card>
                  <SectionHeader title={t('club.contact')} icon="call-outline" />
                  {identity.contact.email ? (
                    <Text style={[styles.value, { color: colors.text }]}>
                      {identity.contact.email}
                    </Text>
                  ) : null}
                  {identity.contact.phone ? (
                    <Text style={[styles.value, { color: colors.text }]}>
                      {identity.contact.phone}
                    </Text>
                  ) : null}
                </Card>
              ) : null}
            </>
          );
        }}
      </ClubGate>
    </Screen>
  );
}

const styles = StyleSheet.create({
  motto: { fontFamily: typography.headline, ...text.title, textAlign: 'center' },
  identityGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  identityItem: { minWidth: '42%', flexGrow: 1, gap: spacing.xs },
  label: { ...text.caption, fontWeight: '700' },
  value: { ...text.bodyLarge },
  nicknameRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  nicknameChip: {
    borderRadius: radius.pill,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
  },
  nicknameText: { ...text.caption, fontWeight: '700' },
  sectionGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  sectionTile: {
    width: '47%',
    flexGrow: 1,
    minHeight: 164,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
    padding: spacing.sm,
    gap: spacing.xs,
  },
  tileHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.xs,
  },
  tileMark: {
    width: 44,
    aspectRatio: 1,
    borderRadius: radius.sm,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  tileArtwork: { width: 38, height: 38 },
  tileBadge: {
    minWidth: 28,
    height: 28,
    borderRadius: radius.pill,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: spacing.xs,
  },
  tileTitle: { ...text.subtitle, fontWeight: '800' },
  tileSubtitle: { ...text.caption },
});
