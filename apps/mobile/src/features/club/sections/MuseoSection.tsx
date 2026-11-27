import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useState } from 'react';
import { FlatList, Modal, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/Button';
import { Pressable } from '@/components/Pressable';
import { Card } from '@/components/Screen';
import {
  ConfidenceBadge,
  HeroHeader,
  MapActions,
  MediaCredit,
  StatCounter,
} from '@/components/club/Editorial';
import { ImageCarousel, ServiceChip } from '@/components/club/VenueWidgets';
import { EmptyState } from '@/components/StateViews';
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

  // Trofeos derivados de titles.json sin duplicar datos (404 = bloque oculto).
  const allEditions = titlesQuery.data?.editions ?? [];
  const featuredEditions =
    museum.trophyEditions.length > 0
      ? allEditions.filter((edition) =>
          museum.trophyEditions.some(
            (ref) => ref.competition === edition.competition && ref.year === edition.year,
          ),
        )
      : allEditions.slice(0, 6);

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
                {room.status !== 'verified' ? (
                  <ConfidenceBadge label={room.name} status={room.status} />
                ) : null}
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
        {museum.practical && museum.practical.status !== 'verified' ? (
          <ConfidenceBadge label={t('club.museo.practical')} status={museum.practical.status} />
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

      {featuredEditions.length > 0 ? (
        <View style={styles.section} testID="museum-trophies-section">
          <SectionTitle>{t('club.museo.trophies')}</SectionTitle>
          <FlatList
            horizontal
            data={featuredEditions}
            keyExtractor={(item) => `${item.competition}-${item.year}`}
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ gap: spacing.sm }}
            renderItem={({ item }) => {
              const trophyPhoto = item.media.find(
                (m) => m.kind === 'photo' && m.status === 'verified',
              );
              return (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`${item.competition} ${item.year}`}
                  onPress={() =>
                    router.push({
                      pathname: '/club/titulos',
                      params: { competition: item.competition, year: String(item.year) },
                    })
                  }
                  style={[
                    styles.trophyCard,
                    { backgroundColor: colors.surface, borderColor: colors.border },
                  ]}
                >
                  {trophyPhoto ? (
                    <Image
                      source={{ uri: trophyPhoto.url }}
                      contentFit="cover"
                      cachePolicy="memory-disk"
                      recyclingKey={trophyPhoto.url}
                      style={styles.trophyImage}
                    />
                  ) : (
                    <View style={[styles.trophyIcon, { backgroundColor: colors.background }]}>
                      <Ionicons name="trophy-outline" size={26} color={colors.primary} />
                    </View>
                  )}
                  <Text style={{ color: colors.primary, ...text.subtitle, fontWeight: '900' }}>
                    {item.year}
                  </Text>
                  <Text
                    numberOfLines={2}
                    style={{ color: colors.text, ...text.body, fontWeight: '700' }}
                  >
                    {item.competition}
                  </Text>
                  {item.status !== 'verified' ? (
                    <ConfidenceBadge label={`${item.year}`} status={item.status} />
                  ) : null}
                </Pressable>
              );
            }}
          />
        </View>
      ) : null}

      {verifiedPieces.length > 0 ? (
        <View style={styles.section} testID="museum-pieces-section">
          <SectionTitle>{t('club.museo.highlights')}</SectionTitle>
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

      {verifiedPhotos.length > 0 ? (
        <View style={styles.section} testID="museum-gallery-section">
          <SectionTitle>{t('club.museo.gallery')}</SectionTitle>
          <ImageCarousel photos={verifiedPhotos} testID="museum-gallery-carousel" />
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
              {selectedPiece.media ? <MediaCredit media={selectedPiece.media} inline /> : null}
              {selectedPiece.status !== 'verified' ? (
                <ConfidenceBadge label={selectedPiece.title} status={selectedPiece.status} />
              ) : null}
              <View style={styles.modalActions}>
                {selectedPiece.sourceUrl ? (
                  <Button
                    label={t('club.museo.source')}
                    variant="secondary"
                    onPress={() => void openExternal(selectedPiece.sourceUrl!)}
                  />
                ) : null}
                <Button label={t('common.close')} onPress={() => setSelectedPiece(null)} />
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
  trophyCard: {
    width: 156,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    padding: spacing.sm,
    gap: spacing.xs,
  },
  trophyIcon: {
    height: 72,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  trophyImage: { width: '100%', height: 72, borderRadius: radius.sm },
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
});
