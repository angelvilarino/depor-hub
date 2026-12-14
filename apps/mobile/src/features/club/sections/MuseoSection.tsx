import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useState } from 'react';
import { FlatList, Modal, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Pressable } from '@/components/Pressable';
import { Card } from '@/components/Screen';
import { HeroHeader, MapActions, StatCounter } from '@/components/club/Editorial';
import { ImageCarousel, ServiceChip } from '@/components/club/VenueWidgets';
import { EmptyState } from '@/components/StateViews';
import { HeroCard, HorizontalCarousel, SectionHeader } from '@/components/ui';
import { useTitles } from '@/data/queries';
import type { ClubT } from '@/data/schemas';
import { formatPrice, museumPieces } from '@/features/club/logic';
import { imageTokens, minTouch, radius, roomAccents, spacing, text } from '@/theme/tokens';
import { useReducedMotion } from '@/theme/useReducedMotion';
import { useTheme } from '@/theme/useTheme';
import { openExternal } from '@/utils/openExternal';
import { MutedText, SectionTitle } from './ui';

type IconName = React.ComponentProps<typeof Ionicons>['name'];
type MuseumPieceItem = NonNullable<ClubT['museum']>['pieces'][number];

const SERVICE_ICONS: Record<string, IconName> = {
  guided_tour: 'person-outline',
  free_entry: 'gift-outline',
  self_guided: 'walk-outline',
  families: 'people-outline',
  groups: 'people-circle-outline',
  audio_guide: 'headset-outline',
  accessibility: 'accessibility-outline',
};

const ROOM_ICONS: Record<'white' | 'gold' | 'blue', IconName> = {
  white: 'albums-outline',
  gold: 'trophy-outline',
  blue: 'sparkles-outline',
};

export function MuseoSection({ club }: { club: ClubT }) {
  const { t, i18n } = useTranslation();
  const { colors, scheme } = useTheme();
  const reduceMotion = useReducedMotion();
  const titlesQuery = useTitles();
  const [selectedPiece, setSelectedPiece] = useState<MuseumPieceItem | null>(null);
  const museum = club.museum;

  if (!museum) return <EmptyState message={t('club.museo.empty')} />;

  const verifiedPhotos = museum.media.filter(
    (media) => media.kind === 'photo' && media.status === 'verified',
  );
  const piecesCount = museum.collectionCount ?? museumPieces(museum.description);
  const visitLink =
    museum.links.find((link) => /entrada|ticket/i.test(`${link.id} ${link.label}`)) ?? null;

  const verifiedPieces = museum.pieces.filter(
    (piece) => piece.media && piece.media.kind === 'photo' && piece.media.status === 'verified',
  );

  // La sala de trofeos reutiliza `titles.json` (no duplica la fuente). El orden
  // y la selección salen de `museum.trophy_editions`; si no está curado, se
  // muestran los títulos oficiales. Sin `titles.json` (404) el bloque se oculta.
  const allEditions = titlesQuery.data?.editions ?? [];
  const editionsByKey = new Map(
    allEditions.map((edition) => [`${edition.competition}|${edition.year}`, edition] as const),
  );
  const featuredEditions =
    museum.trophyEditions.length > 0
      ? museum.trophyEditions
          .map((ref) => editionsByKey.get(`${ref.competition}|${ref.year}`))
          .filter((edition): edition is NonNullable<typeof edition> => Boolean(edition))
      : allEditions.filter((edition) => edition.official);

  const practicalSchedule = museum.practical?.schedule;
  const hasVerifiedSchedule = Boolean(
    practicalSchedule &&
    practicalSchedule.status === 'verified' &&
    (practicalSchedule.days || practicalSchedule.hours),
  );
  const scheduleText = hasVerifiedSchedule
    ? [practicalSchedule?.days, practicalSchedule?.hours].filter(Boolean).join(' · ')
    : museum.schedule;
  const practicalAccess = museum.practical?.access;

  const trophyRoom =
    featuredEditions.length > 0 ? (
      <View style={styles.section} testID="museum-trophies-section">
        <SectionHeader
          icon="trophy-outline"
          subtitle={t('club.museo.trophiesCount', { count: featuredEditions.length })}
          title={t('club.museo.trophies')}
        />
        <HorizontalCarousel
          accessibilityLabel={t('club.museo.trophies')}
          data={featuredEditions}
          itemWidth={280}
          keyExtractor={(item) =>
            item.detailSlug ?? item.slug ?? `${item.competition}-${item.year}`
          }
          renderItem={(item) => {
            const trophyPhoto = item.media.find(
              (media) => media.kind === 'photo' && media.status === 'verified',
            );
            const slug = item.detailSlug ?? item.slug;
            const openEdition = () => {
              if (slug) {
                router.push({ pathname: '/club/titulo/[slug]', params: { slug } });
                return;
              }
              router.push({
                pathname: '/club/titulos',
                params: { competition: item.competition, year: String(item.year) },
              });
            };
            return (
              <HeroCard
                accessibilityLabel={`${item.competition} ${item.year}`}
                height={248}
                image={trophyPhoto?.url}
                imageFallback={<TrophyFallback year={item.year} />}
                onPress={openEdition}
                overline={String(item.year)}
                subtitle={item.headline}
                testID={slug ? `museum-trophy-${slug}` : `museum-trophy-${item.year}`}
                title={item.competition}
              />
            );
          }}
        />
      </View>
    ) : null;

  const gallery =
    verifiedPhotos.length > 0 ? (
      <View style={styles.section} testID="museum-gallery-section">
        <SectionHeader
          icon="images-outline"
          subtitle={t('club.museo.galleryCount', { count: verifiedPhotos.length })}
          title={t('club.museo.gallery')}
        />
        <ImageCarousel photos={verifiedPhotos} height={220} testID="museum-gallery-carousel" />
      </View>
    ) : null;

  return (
    <View style={{ gap: spacing.md }}>
      <HeroHeader
        title={museum.name ?? t('club.sections.museo.title')}
        subtitle={museum.location}
        icon="business-outline"
        image={verifiedPhotos[0]?.url}
        credit={verifiedPhotos[0]}
        chips={museum.location ? [museum.location] : []}
      />

      {piecesCount !== null ? (
        <View style={styles.section} testID="museum-collection-section">
          <SectionTitle>{t('club.museo.collection')}</SectionTitle>
          <View style={styles.stats}>
            <StatCounter
              icon="albums-outline"
              prefix="+"
              value={piecesCount}
              label={t('club.museo.pieces')}
              locale={i18n.language}
            />
          </View>
        </View>
      ) : null}

      {museum.services.length > 0 ? (
        <View style={styles.section} testID="museum-services-section">
          <SectionTitle>{t('club.museo.services')}</SectionTitle>
          <View style={styles.chips}>
            {museum.services.map((key) => (
              <ServiceChip
                key={key}
                icon={SERVICE_ICONS[key] ?? 'checkmark-circle-outline'}
                label={t(`club.museo.serviceKeys.${key}`, { defaultValue: key })}
              />
            ))}
          </View>
        </View>
      ) : null}

      {trophyRoom}
      {gallery}

      {museum.rooms.length > 0 ? (
        <View style={styles.section} testID="museum-rooms-section">
          <SectionTitle>{t('club.museo.rooms')}</SectionTitle>
          {museum.rooms.map((room) => {
            const accent = roomAccents[scheme][room.accent];
            const roomPhotos = room.media.filter(
              (m) => m.kind === 'photo' && m.status === 'verified',
            );
            return (
              <View
                key={room.id}
                testID={`museum-room-${room.id}`}
                style={[
                  styles.roomCard,
                  { backgroundColor: accent.background, borderColor: accent.border },
                ]}
              >
                <View style={styles.roomHeader}>
                  <Ionicons name={ROOM_ICONS[room.accent]} size={20} color={accent.icon} />
                  <Text
                    style={{ color: accent.text, ...text.subtitle, fontWeight: '800', flex: 1 }}
                  >
                    {room.name}
                  </Text>
                </View>
                {room.description ? (
                  <Text numberOfLines={3} style={{ color: accent.text, ...text.body }}>
                    {room.description}
                  </Text>
                ) : null}
                {roomPhotos.length > 0 ? <ImageCarousel photos={roomPhotos} height={150} /> : null}
              </View>
            );
          })}
        </View>
      ) : null}

      <Card>
        <SectionTitle>{t('club.museo.practical')}</SectionTitle>
        {museum.description ? (
          <Text style={{ color: colors.text, ...text.bodyLarge }}>{museum.description}</Text>
        ) : null}

        <View style={styles.practicalRow}>
          <Ionicons name="time-outline" size={18} color={colors.primary} />
          <View style={{ flex: 1, gap: spacing.xs / 2 }}>
            {scheduleText ? (
              <>
                <Text style={{ color: colors.textMuted, ...text.caption, fontWeight: '700' }}>
                  {t('club.museo.schedule')}
                </Text>
                <Text style={{ color: colors.text, ...text.bodyLarge }}>{scheduleText}</Text>
              </>
            ) : (
              <MutedText>{t('club.museo.schedulePending')}</MutedText>
            )}
          </View>
        </View>

        {practicalAccess?.publicTransport ? (
          <PracticalItem
            icon="bus-outline"
            label={t('club.museo.transport')}
            value={practicalAccess.publicTransport}
          />
        ) : null}
        {practicalAccess?.parking ? (
          <PracticalItem
            icon="car-outline"
            label={t('club.museo.parking')}
            value={practicalAccess.parking}
          />
        ) : null}
        {practicalAccess?.accessibility ? (
          <PracticalItem
            icon="accessibility-outline"
            label={t('club.museo.accessibility')}
            value={practicalAccess.accessibility}
          />
        ) : null}
        {practicalAccess?.note ? (
          <PracticalItem
            icon="enter-outline"
            label={t('club.museo.access')}
            value={practicalAccess.note}
          />
        ) : null}

        {club.stadium?.coordinates ? (
          <MapActions
            latitude={club.stadium.coordinates.lat}
            longitude={club.stadium.coordinates.lon}
            label={museum.name ?? t('club.sections.museo.title')}
          />
        ) : null}

        {visitLink ? (
          <Pressable
            accessibilityRole="link"
            accessibilityLabel={visitLink.label}
            onPress={() => void openExternal(visitLink.url)}
            style={styles.primaryLink}
          >
            <Ionicons name="ticket-outline" size={18} color={colors.primary} />
            <Text style={{ color: colors.primary, ...text.bodyLarge, fontWeight: '700', flex: 1 }}>
              {visitLink.label}
            </Text>
            <Ionicons name="open-outline" size={18} color={colors.primary} />
          </Pressable>
        ) : null}
      </Card>

      {museum.prices.length > 0 ? (
        <Card>
          <SectionTitle>{t('club.museo.prices')}</SectionTitle>
          {museum.prices.map((price) => (
            <View key={price.label} style={{ gap: spacing.xs }}>
              <View style={styles.row}>
                <Ionicons name="pricetag-outline" size={16} color={colors.primary} />
                <Text style={{ color: colors.text, ...text.bodyLarge, fontWeight: '600', flex: 1 }}>
                  {price.label}
                </Text>
                {price.priceEur !== null ? (
                  <Text style={{ color: colors.text, ...text.bodyLarge, fontWeight: '700' }}>
                    {formatPrice(price.priceEur, i18n.language)}
                  </Text>
                ) : null}
              </View>
              {price.note ? <MutedText>{price.note}</MutedText> : null}
            </View>
          ))}
        </Card>
      ) : null}

      {verifiedPieces.length > 0 ? (
        <View style={styles.section} testID="museum-pieces-section">
          <SectionHeader title={t('club.museo.highlights')} />
          <FlatList
            horizontal
            data={verifiedPieces}
            keyExtractor={(item) => item.id}
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ gap: spacing.sm }}
            renderItem={({ item }) => (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={item.title}
                onPress={() => setSelectedPiece(item)}
                style={[
                  styles.pieceCard,
                  { backgroundColor: colors.surface, borderColor: colors.border },
                ]}
              >
                {item.media ? (
                  <Image
                    source={{ uri: item.media.url }}
                    contentFit="cover"
                    cachePolicy="memory-disk"
                    recyclingKey={item.media.url}
                    style={styles.pieceImage}
                  />
                ) : null}
                <View style={styles.pieceBody}>
                  <Text style={{ color: colors.primary, ...text.caption, fontWeight: '700' }}>
                    {t(`club.museo.pieceCategories.${item.category}`, {
                      defaultValue: item.category,
                    })}
                    {item.year ? ` · ${item.year}` : ''}
                  </Text>
                  <Text
                    numberOfLines={2}
                    style={{ color: colors.text, ...text.bodyLarge, fontWeight: '700' }}
                  >
                    {item.title}
                  </Text>
                  {item.description ? (
                    <Text numberOfLines={2} style={{ color: colors.textMuted, ...text.caption }}>
                      {item.description}
                    </Text>
                  ) : null}
                </View>
              </Pressable>
            )}
          />
        </View>
      ) : null}

      {museum.links.length > 1 ? (
        <Card>
          <SectionTitle>{t('club.museo.links')}</SectionTitle>
          {museum.links
            .filter((link) => link.id !== visitLink?.id)
            .map((link) => (
              <Pressable
                key={link.id}
                accessibilityRole="link"
                accessibilityLabel={link.label}
                onPress={() => void openExternal(link.url)}
                style={styles.link}
              >
                <Text
                  style={{ color: colors.primary, ...text.bodyLarge, fontWeight: '600', flex: 1 }}
                >
                  {link.label}
                </Text>
                <Ionicons name="open-outline" size={18} color={colors.primary} />
              </Pressable>
            ))}
        </Card>
      ) : null}

      <Modal
        visible={selectedPiece !== null}
        transparent
        animationType={reduceMotion ? 'none' : 'fade'}
        presentationStyle="overFullScreen"
        onRequestClose={() => setSelectedPiece(null)}
      >
        <View style={styles.modalBackdrop}>
          {selectedPiece ? (
            <View
              accessibilityViewIsModal
              onAccessibilityEscape={() => setSelectedPiece(null)}
              testID="museum-piece-modal"
              style={[
                styles.modalCard,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              {selectedPiece.media ? (
                <Image
                  source={{ uri: selectedPiece.media.url }}
                  contentFit="cover"
                  cachePolicy="memory-disk"
                  recyclingKey={selectedPiece.media.url}
                  style={styles.modalImage}
                />
              ) : null}
              <Text style={{ color: colors.primary, ...text.caption, fontWeight: '700' }}>
                {t(`club.museo.pieceCategories.${selectedPiece.category}`, {
                  defaultValue: selectedPiece.category,
                })}
                {selectedPiece.year ? ` · ${selectedPiece.year}` : ''}
              </Text>
              <Text style={{ color: colors.text, ...text.title, fontWeight: '800' }}>
                {selectedPiece.title}
              </Text>
              {selectedPiece.description ? (
                <Text style={{ color: colors.textMuted, ...text.body }}>
                  {selectedPiece.description}
                </Text>
              ) : null}
              <View style={styles.modalActions}>
                {selectedPiece.sourceUrl ? (
                  <Pressable
                    accessibilityRole="link"
                    accessibilityLabel={t('club.museo.source')}
                    onPress={() => void openExternal(selectedPiece.sourceUrl!)}
                    style={[styles.modalClose, { borderColor: colors.border }]}
                  >
                    <Text style={{ color: colors.primary, ...text.bodyLarge, fontWeight: '700' }}>
                      {t('club.museo.source')}
                    </Text>
                  </Pressable>
                ) : null}
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={t('common.close')}
                  onPress={() => setSelectedPiece(null)}
                  style={[styles.modalClose, { borderColor: colors.border }]}
                >
                  <Text style={{ color: colors.text, ...text.bodyLarge, fontWeight: '700' }}>
                    {t('common.close')}
                  </Text>
                </Pressable>
              </View>
            </View>
          ) : null}
        </View>
      </Modal>
    </View>
  );
}

function PracticalItem({ icon, label, value }: { icon: IconName; label: string; value: string }) {
  const { colors } = useTheme();
  return (
    <View style={styles.practicalRow}>
      <Ionicons name={icon} size={18} color={colors.primary} />
      <View style={{ flex: 1, gap: spacing.xs / 2 }}>
        <Text style={{ color: colors.textMuted, ...text.caption, fontWeight: '700' }}>{label}</Text>
        <Text style={{ color: colors.text, ...text.body }}>{value}</Text>
      </View>
    </View>
  );
}

/** Ilustración neutra para un trofeo sin foto verificada: nunca un hueco. */
function TrophyFallback({ year }: { year: number }) {
  const { colors } = useTheme();
  return (
    <LinearGradient
      colors={[colors.poster.stops[1], colors.poster.stops[0]]}
      style={styles.trophyFallback}
      testID="museum-trophy-fallback"
    >
      <Ionicons name="trophy-outline" size={54} color={colors.poster.accent} />
      <Text style={{ color: colors.poster.text, ...text.subtitle, fontWeight: '800' }}>{year}</Text>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  section: { gap: spacing.sm },
  stats: { flexDirection: 'row', gap: spacing.sm },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  roomCard: {
    borderRadius: radius.md,
    borderWidth: 1,
    padding: spacing.md,
    gap: spacing.sm,
  },
  roomHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  practicalRow: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  primaryLink: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderRadius: radius.sm,
  },
  link: {
    minHeight: minTouch,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderRadius: radius.sm,
  },
  trophyFallback: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
  },
  pieceCard: {
    width: 204,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  pieceImage: { width: '100%', height: 120 },
  pieceBody: { padding: spacing.sm, gap: spacing.xs / 2 },
  modalBackdrop: {
    flex: 1,
    backgroundColor: imageTokens.backdrop,
    justifyContent: 'center',
    padding: spacing.md,
  },
  modalCard: {
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    padding: spacing.md,
    gap: spacing.sm,
  },
  modalImage: { width: '100%', height: 200, borderRadius: radius.md },
  modalActions: { gap: spacing.xs },
  modalClose: {
    minHeight: minTouch,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.sm,
    borderWidth: StyleSheet.hairlineWidth,
  },
});
