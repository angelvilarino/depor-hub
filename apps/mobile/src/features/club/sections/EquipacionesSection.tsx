import { Ionicons } from '@expo/vector-icons';
import { useMemo, useState } from 'react';
import { Modal, SectionList, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import Animated, { FadeInUp } from 'react-native-reanimated';
import { useTranslation } from 'react-i18next';
import { ClubImage } from '@/components/club/ClubImage';
import { EmptyState } from '@/components/StateViews';
import { Pressable } from '@/components/Pressable';
import { FilterBar, PhotoImage } from '@/components/ui';
import type { ClubT, KitT, SeasonKitsT } from '@/data/schemas';
import { decadeLabel, groupSeasonsByDecade, kitTypeKey } from '@/features/club/logic';
import { useReducedMotion } from '@/theme/useReducedMotion';
import { imageTokens, minTouch, motion, radius, spacing, text, typography } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

type DecadeSection = { title: string; decade: number; data: SeasonKitsT[] };
type ZoomTarget = { uri: string; label: string };

/** Foto verificada de la equipación; null conserva la ilustración publicada. */
function kitPhoto(kit: KitT): string | null {
  return kit.media?.kind === 'photo' && kit.media.status === 'verified' ? kit.media.url : null;
}

function KitCard({
  season,
  kit,
  cardWidth,
  imageHeight,
  onZoom,
  index,
}: {
  season: string;
  kit: KitT;
  cardWidth: number;
  imageHeight: number;
  onZoom: (target: ZoomTarget) => void;
  index: number;
}) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const reduced = useReducedMotion();

  const type = t(kitTypeKey(kit.type));
  const details = [kit.manufacturer, kit.chestSponsor].filter(Boolean).join(' · ');
  const extraSponsors = [
    kit.sleeveSponsor
      ? t('club.equipaciones.sleeveSponsorValue', { name: kit.sleeveSponsor })
      : null,
    kit.backSponsor ? t('club.equipaciones.backSponsorValue', { name: kit.backSponsor }) : null,
  ].filter(Boolean);
  const colorsText = kit.colors.length > 0 ? kit.colors.join(' / ') : null;
  const photo = kitPhoto(kit);
  const illustration = !photo && Boolean(kit.image?.toLowerCase().endsWith('.svg'));
  const zoomUri = photo;
  const label = `${season} · ${type}`;

  const picture = (
    <ClubImage
      label={label}
      path={kit.image}
      remoteUrl={photo}
      width={cardWidth - spacing.sm * 2}
      height={imageHeight}
      borderRadius={radius.sm}
      placeholderLabel={t('club.noImage')}
      illustrationColors={kit.colors}
      testID={`kit-${season}-${kit.type}`}
    />
  );

  return (
    <Animated.View
      entering={
        reduced ? undefined : FadeInUp.duration(motion.standard).delay(index * motion.stagger)
      }
      style={[styles.kitCard, { backgroundColor: colors.surface, borderColor: colors.border }]}
    >
      {zoomUri ? (
        <Pressable
          accessibilityLabel={t('club.equipaciones.viewPhoto', { label })}
          accessibilityRole="button"
          onPress={() => onZoom({ uri: zoomUri, label })}
        >
          {picture}
          <View pointerEvents="none" style={styles.zoomBadge}>
            <Ionicons color={imageTokens.text} name="expand-outline" size={16} />
          </View>
        </Pressable>
      ) : (
        picture
      )}
      <View style={styles.kitCopy}>
        <Text style={{ color: colors.text, ...text.bodyLarge, fontWeight: '700' }}>{type}</Text>
        {details ? <Text style={{ color: colors.textMuted, ...text.body }}>{details}</Text> : null}
        {extraSponsors.map((line) => (
          <Text key={line} style={{ color: colors.textMuted, ...text.body }}>
            {line}
          </Text>
        ))}
        {colorsText ? (
          <Text style={{ color: colors.textMuted, ...text.body }}>
            {t('club.equipaciones.colorsValue', { colors: colorsText })}
          </Text>
        ) : null}
        {kit.description ? (
          <Text style={{ color: colors.textMuted, ...text.body }}>{kit.description}</Text>
        ) : null}
        {illustration ? (
          <Text style={{ color: colors.textMuted, ...text.caption, fontWeight: '700' }}>
            {t('club.equipaciones.illustration')}
          </Text>
        ) : null}
      </View>
    </Animated.View>
  );
}

function SeasonBlock({
  season,
  cardWidth,
  imageHeight,
  onZoom,
}: {
  season: SeasonKitsT;
  cardWidth: number;
  imageHeight: number;
  onZoom: (target: ZoomTarget) => void;
}) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  return (
    <View style={[styles.seasonBlock, { width: cardWidth }]}>
      <View style={styles.seasonHeader}>
        <Text style={{ color: colors.text, ...text.title, fontWeight: '800' }}>
          {season.season}
        </Text>
        <Text style={{ color: colors.textMuted, ...text.caption }}>
          {t('club.equipaciones.kitCount', { count: season.kits.length })}
        </Text>
      </View>
      {season.kits.map((kit, index) => (
        <KitCard
          imageHeight={imageHeight}
          index={index}
          cardWidth={cardWidth}
          key={`${season.season}-${kit.type}-${index}`}
          kit={kit}
          onZoom={onZoom}
          season={season.season}
        />
      ))}
    </View>
  );
}

export function EquipacionesSection({ club }: { club: ClubT }) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const reduced = useReducedMotion();
  const { width: windowWidth } = useWindowDimensions();
  const [kitFilter, setKitFilter] = useState<string | null>(null);
  const [decadeFilter, setDecadeFilter] = useState<string | null>(null);
  const [zoom, setZoom] = useState<ZoomTarget | null>(null);

  const groups = useMemo(() => groupSeasonsByDecade(club.kits, 'desc'), [club.kits]);
  const sections = useMemo<DecadeSection[]>(
    () =>
      groups.map((group) => ({
        title: decadeLabel(group.decade),
        decade: group.decade,
        data: group.seasons,
      })),
    [groups],
  );
  const filteredSections = useMemo(
    () =>
      sections
        .filter((section) => decadeFilter === null || String(section.decade) === decadeFilter)
        .map((section) => ({
          ...section,
          data: section.data
            .map((season) => ({
              ...season,
              kits: kitFilter ? season.kits.filter((kit) => kit.type === kitFilter) : season.kits,
            }))
            .filter((season) => season.kits.length > 0),
        }))
        .filter((section) => section.data.length > 0),
    [decadeFilter, kitFilter, sections],
  );
  const kitTypes = [...new Set(club.kits.flatMap((season) => season.kits.map((kit) => kit.type)))];

  const cardWidth = Math.min(windowWidth - spacing.md * 2, 640);
  const imageHeight = Math.max(200, Math.min(Math.round(cardWidth * 0.9), 380));

  return (
    <View style={styles.container}>
      <SectionList
        sections={filteredSections}
        stickySectionHeadersEnabled
        extraData={`${kitFilter ?? ''}-${decadeFilter ?? ''}`}
        keyExtractor={(item) => item.season}
        initialNumToRender={5}
        contentContainerStyle={styles.listContent}
        ListHeaderComponent={
          <View style={[styles.header, { width: cardWidth }]}>
            <Text style={{ color: colors.textMuted, ...text.body, lineHeight: 20 }}>
              {t('club.equipaciones.intro')}
            </Text>
            <FilterBar
              accessibilityLabel={t('club.equipaciones.filterTypes')}
              allLabel={t('club.equipaciones.allTypes')}
              clearLabel={t('common.clearFilters')}
              onChange={setKitFilter}
              options={kitTypes.map((type) => ({
                value: type,
                label: t(`club.kitTypes.${type}`),
              }))}
              testID="kit-filter-types"
              value={kitFilter}
            />
            <FilterBar
              accessibilityLabel={t('club.equipaciones.filterDecades')}
              allLabel={t('club.equipaciones.allDecades')}
              clearLabel={t('common.clearFilters')}
              onChange={setDecadeFilter}
              options={sections.map((section) => ({
                value: String(section.decade),
                label: section.title,
              }))}
              testID="kit-filter-decades"
              value={decadeFilter}
            />
          </View>
        }
        ListEmptyComponent={
          <View style={[styles.emptyWrap, { width: cardWidth }]}>
            <EmptyState message={t('club.equipaciones.empty')} />
          </View>
        }
        renderSectionHeader={({ section }) => (
          <View
            style={[
              styles.sectionHeader,
              { backgroundColor: colors.background, borderBottomColor: colors.border },
            ]}
          >
            <Text
              accessibilityRole="header"
              style={{
                color: colors.text,
                fontFamily: typography.headline,
                ...text.heading,
              }}
            >
              {section.title}
            </Text>
          </View>
        )}
        renderItem={({ item }) => (
          <SeasonBlock
            cardWidth={cardWidth}
            imageHeight={imageHeight}
            onZoom={setZoom}
            season={item}
          />
        )}
      />

      <Modal
        animationType={reduced ? 'none' : 'fade'}
        onRequestClose={() => setZoom(null)}
        presentationStyle="overFullScreen"
        transparent
        visible={zoom !== null}
      >
        <View style={styles.backdrop}>
          <View accessibilityViewIsModal style={styles.viewer} testID="kit-photo-viewer">
            <View style={styles.viewerHeader}>
              <Text
                accessibilityRole="header"
                numberOfLines={1}
                style={{ color: imageTokens.text, ...text.subtitle, fontWeight: '800' }}
              >
                {zoom?.label ?? ''}
              </Text>
              <Pressable
                accessibilityLabel={t('common.close')}
                accessibilityRole="button"
                onPress={() => setZoom(null)}
                style={styles.closeButton}
              >
                <Ionicons color={imageTokens.text} name="close" size={26} />
              </Pressable>
            </View>
            <View style={styles.viewerStage}>
              {zoom ? (
                <PhotoImage
                  accessibilityLabel={zoom.label}
                  contentFit="contain"
                  rounded={radius.md}
                  style={styles.viewerImage}
                  uri={zoom.uri}
                />
              ) : null}
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  listContent: {
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.xl,
  },
  header: {
    gap: spacing.sm,
    paddingTop: spacing.xs,
    paddingBottom: spacing.sm,
    alignSelf: 'center',
  },
  emptyWrap: { alignSelf: 'center', paddingTop: spacing.lg },
  sectionHeader: {
    alignSelf: 'stretch',
    marginHorizontal: -spacing.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  seasonBlock: { gap: spacing.sm, paddingBottom: spacing.md, alignSelf: 'center' },
  seasonHeader: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  kitCard: {
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
    padding: spacing.sm,
    gap: spacing.sm,
  },
  kitCopy: { gap: spacing.xs, paddingHorizontal: spacing.xs, paddingBottom: spacing.xs },
  zoomBadge: {
    position: 'absolute',
    right: spacing.sm,
    bottom: spacing.sm,
    width: 28,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.pill,
    backgroundColor: imageTokens.scrim,
  },
  backdrop: { flex: 1, backgroundColor: imageTokens.backdrop },
  viewer: { flex: 1 },
  viewerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.lg,
    paddingBottom: spacing.sm,
  },
  closeButton: {
    width: minTouch,
    height: minTouch,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.pill,
  },
  viewerStage: {
    flex: 1,
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.xl,
  },
  viewerImage: { flex: 1, width: '100%' },
});
