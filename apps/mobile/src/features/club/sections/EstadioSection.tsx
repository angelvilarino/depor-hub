import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useCallback, useRef, useState } from 'react';
import {
  Alert,
  type LayoutChangeEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/Button';
import { Pressable } from '@/components/Pressable';
import { StatCounter } from '@/components/club/Editorial';
import { ImageCarousel } from '@/components/club/VenueWidgets';
import { FilterBar, HeroCard, PhotoImage } from '@/components/ui';
import { EmptyState } from '@/components/StateViews';
import type { ClubT, MediaRefT, StadiumServiceT } from '@/data/schemas';
import { formatDate, formatSeats } from '@/features/club/logic';
import { openDirections, openMapLocation } from '@/features/club/openMap';
import { minTouch, motion, radius, spacing, text } from '@/theme/tokens';
import { useReducedMotion } from '@/theme/useReducedMotion';
import { useTheme } from '@/theme/useTheme';
import { MutedText, SectionTitle, TagList } from './ui';

type AnchorId = 'ficha' | 'gradas' | 'servicios' | 'historia' | 'galeria';

const CHIPS_HEIGHT = 56;
const GALLERY_CATEGORIES = [
  'exterior',
  'interior',
  'pitch',
  'stands',
  'facilities',
  'history',
  'other',
] as const;

const SERVICE_ICONS: Record<string, keyof typeof Ionicons.glyphMap> = {
  locker_room: 'shirt-outline',
  sauna: 'flame-outline',
  medical: 'medkit-outline',
  recovery: 'fitness-outline',
  anti_doping: 'flask-outline',
  office: 'business-outline',
  scoreboard: 'tv-outline',
  restroom: 'body-outline',
  media: 'mic-outline',
  press_room: 'newspaper-outline',
  honor_box: 'star-outline',
  vip_box: 'diamond-outline',
  hospitality: 'wine-outline',
  store: 'bag-handle-outline',
  accessibility: 'accessibility-outline',
  audio_description: 'headset-outline',
  other: 'information-circle-outline',
};

type StadiumPhoto = MediaRefT & {
  id?: string;
  caption?: string | null;
  category?: string | null;
  featured?: boolean;
};

type StadiumTimelineEntry = {
  year: string;
  title: string;
  detail?: string | null;
  photo?: MediaRefT | null;
};

export function EstadioSection({ club }: { club: ClubT }) {
  const { t, i18n } = useTranslation();
  const { colors } = useTheme();
  const { width } = useWindowDimensions();
  const reduceMotion = useReducedMotion();
  const [mapFailed, setMapFailed] = useState(false);
  const [active, setActive] = useState<AnchorId>('ficha');
  const [category, setCategory] = useState<string | null>(null);
  const scrollRef = useRef<Animated.ScrollView>(null);
  const anchorsRef = useRef<Partial<Record<AnchorId, number>>>({});
  const stadium = club.stadium;

  const locale = i18n.language;

  const scrollTo = useCallback(
    (id: AnchorId) => {
      const y = anchorsRef.current[id];
      if (y === undefined) return;
      setActive(id);
      scrollRef.current?.scrollTo({
        y: Math.max(0, y - CHIPS_HEIGHT),
        animated: !reduceMotion,
      });
    },
    [reduceMotion],
  );

  const onSectionLayout = useCallback(
    (id: AnchorId) => (event: LayoutChangeEvent) => {
      anchorsRef.current[id] = event.nativeEvent.layout.y;
    },
    [],
  );

  const onScroll = useCallback((event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const y = event.nativeEvent.contentOffset.y + CHIPS_HEIGHT + 1;
    let current: AnchorId = 'ficha';
    const ordered = (Object.keys(anchorsRef.current) as AnchorId[])
      .map((id) => [id, anchorsRef.current[id]] as const)
      .filter((entry): entry is readonly [AnchorId, number] => entry[1] !== undefined)
      .sort((left, right) => left[1] - right[1]);
    for (const [id, offset] of ordered) {
      if (y >= offset) current = id;
    }
    setActive((previous) => (previous === current ? previous : current));
  }, []);

  if (!stadium) return <EmptyState message={t('club.estadio.empty')} />;

  const opened = formatDate(stadium.openedOn, locale);
  const capacity = stadium.capacity;
  const coordinates = stadium.coordinates;
  const galleryPhotos: StadiumPhoto[] = stadium.gallery.filter(
    (item) => item.status === 'verified' && item.kind === 'photo',
  );
  const mediaPhotos: StadiumPhoto[] = stadium.media.filter(
    (item) => item.status === 'verified' && item.kind === 'photo',
  );
  // La galería curada es la fuente principal; `media` cubre estadios que aún no
  // tienen fichas de galería. Nunca se mezclan para no duplicar fotos.
  const photos: StadiumPhoto[] = galleryPhotos.length > 0 ? galleryPhotos : mediaPhotos;
  const heroPhoto = photos.find((photo) => photo.featured) ?? photos[0] ?? null;
  const verifiedAlternatives = stadium.capacityAlternatives.filter((alternative) =>
    Boolean(alternative.sourceUrl),
  );
  const services = stadium.services.filter((service) => service.status === 'verified');
  const galleryCategories = GALLERY_CATEGORIES.filter((value) =>
    galleryPhotos.some((item) => item.category === value),
  );
  const visiblePhotos =
    category === null ? photos : photos.filter((item) => item.category === category);
  const photoById = (id: string): MediaRefT | null =>
    galleryPhotos.find((item) => item.id === id) ?? null;
  const timelineEntries: StadiumTimelineEntry[] = [
    ...(stadium.openedOn
      ? [
          {
            year: stadium.openedOn.slice(0, 4),
            title: t('club.estadio.inauguration'),
            detail: opened,
            photo: photoById('placa-conmemorativa'),
          },
        ]
      : []),
    ...stadium.renovations.map((detail, index) => ({
      year: detail.match(/^\d{4}/)?.[0] ?? t('club.estadio.unknownYear'),
      title: t('club.estadio.renovationEntry'),
      detail,
      photo: index === 0 ? photoById('monumento-mundial-82') : null,
    })),
  ];
  const chipItems: { id: AnchorId; label: string }[] = [
    { id: 'ficha', label: t('club.estadio.anchors.ficha') },
    ...(stadium.zones.length > 0
      ? [{ id: 'gradas' as const, label: t('club.estadio.anchors.gradas') }]
      : []),
    ...(services.length > 0
      ? [{ id: 'servicios' as const, label: t('club.estadio.anchors.servicios') }]
      : []),
    ...(timelineEntries.length > 0
      ? [{ id: 'historia' as const, label: t('club.estadio.anchors.historia') }]
      : []),
    ...(photos.length > 0
      ? [{ id: 'galeria' as const, label: t('club.estadio.anchors.galeria') }]
      : []),
  ];

  const openMap = async () => {
    if (!coordinates) return;
    const openedMap = await openMapLocation(coordinates.lat, coordinates.lon, stadium.name);
    if (!openedMap) {
      setMapFailed(true);
      Alert.alert(t('club.estadio.mapError'));
    }
  };

  const startRoute = async () => {
    if (!coordinates) return;
    const openedRoute = await openDirections(coordinates.lat, coordinates.lon);
    if (!openedRoute) {
      setMapFailed(true);
      Alert.alert(t('club.estadio.mapError'));
    }
  };

  return (
    <Animated.ScrollView
      ref={scrollRef}
      onScroll={onScroll}
      scrollEventThrottle={16}
      stickyHeaderIndices={[1]}
      contentContainerStyle={styles.content}
      style={{ flex: 1, backgroundColor: colors.background }}
    >
      <View style={styles.heroBlock}>
        <HeroCard
          title={stadium.name}
          subtitle={stadium.address}
          overline={t('club.estadio.heroOverline')}
          image={heroPhoto?.url}
          chips={[stadium.dimensions, stadium.pitch].filter((chip): chip is string =>
            Boolean(chip),
          )}
          testID="estadio-hero"
        />
        <View style={styles.stats}>
          {capacity ? (
            <StatCounter
              value={capacity.total}
              label={t('club.estadio.spectators')}
              locale={locale}
            />
          ) : null}
          {stadium.openedOn ? (
            <StatCounter
              value={Number(stadium.openedOn.slice(0, 4))}
              label={t('club.estadio.openedYear')}
              locale={locale}
            />
          ) : null}
        </View>
        {stadium.description ? (
          <Text style={{ color: colors.text, ...text.bodyLarge }}>{stadium.description}</Text>
        ) : null}
        {coordinates ? (
          <View style={styles.mapRow}>
            <View style={styles.mapButton}>
              <Button label={t('club.estadio.openMap')} onPress={() => void openMap()} />
            </View>
            <View style={styles.mapButton}>
              <Button
                label={t('club.estadio.visit')}
                variant="secondary"
                onPress={() => void startRoute()}
              />
            </View>
          </View>
        ) : null}
        {mapFailed ? <MutedText>{t('club.estadio.mapError')}</MutedText> : null}
      </View>

      <View
        style={[
          styles.chipsBar,
          { backgroundColor: colors.background, borderColor: colors.border },
        ]}
      >
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chips}
          accessibilityLabel={t('club.estadio.chipsA11y')}
        >
          {chipItems.map((anchor) => {
            const selected = active === anchor.id;
            return (
              <Pressable
                key={anchor.id}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                onPress={() => scrollTo(anchor.id)}
                style={[
                  styles.chip,
                  {
                    backgroundColor: selected ? colors.primary : colors.surface,
                    borderColor: selected ? colors.primary : colors.border,
                  },
                ]}
              >
                <Text
                  style={{
                    color: selected ? colors.onPrimary : colors.text,
                    ...text.body,
                    fontWeight: '700',
                  }}
                >
                  {anchor.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      <View
        testID="estadio-section-ficha"
        onLayout={onSectionLayout('ficha')}
        style={styles.section}
      >
        <SectionTitle>{t('club.estadio.anchors.ficha')}</SectionTitle>
        <View style={styles.tiles}>
          <Tile icon="location-outline" label={t('club.estadio.address')} value={stadium.address} />
          <Tile icon="calendar-outline" label={t('club.estadio.opened')} value={opened} />
          <Tile icon="leaf-outline" label={t('club.estadio.pitch')} value={stadium.pitch} />
          <Tile
            icon="resize-outline"
            label={t('club.estadio.dimensions')}
            value={stadium.dimensions}
          />
          <Tile
            icon="train-outline"
            label={t('club.estadio.transport')}
            value={stadium.transport}
          />
          <Tile icon="car-outline" label={t('club.estadio.parking')} value={stadium.parking} />
          <Tile
            icon="construct-outline"
            label={t('club.estadio.renovations')}
            value={stadium.renovations.join(' · ')}
            wide
          />
          <Tile icon="walk-outline" label={t('club.estadio.access')} value={stadium.access} wide />
        </View>

        {capacity ? (
          <View style={{ gap: spacing.sm }}>
            <Text style={{ color: colors.text, ...text.bodyLarge, fontWeight: '700' }}>
              {t('club.estadio.capacity')}
            </Text>
            <Text style={{ color: colors.text, ...text.bodyLarge }}>
              {t('club.estadio.capacityTotal', {
                seats: formatSeats(capacity.total, locale),
              })}
            </Text>
            <MutedText>{t('club.estadio.capacityNote')}</MutedText>
          </View>
        ) : (
          <MutedText>{t('club.estadio.noCapacity')}</MutedText>
        )}

        {verifiedAlternatives.length > 0 ? (
          <View style={{ gap: spacing.sm }}>
            <Text style={{ color: colors.text, ...text.bodyLarge, fontWeight: '700' }}>
              {t('club.estadio.capacityAlternatives')}
            </Text>
            {verifiedAlternatives.map((alternative) => (
              <View key={`${alternative.label}-${alternative.total}`} style={{ gap: spacing.xs }}>
                <Text style={{ color: colors.text, fontWeight: '700' }}>
                  {alternative.label} · {formatSeats(alternative.total, locale)}
                </Text>
                {alternative.note ? <MutedText>{alternative.note}</MutedText> : null}
              </View>
            ))}
          </View>
        ) : null}
      </View>

      {stadium.zones.length > 0 ? (
        <View
          testID="estadio-section-gradas"
          onLayout={onSectionLayout('gradas')}
          style={styles.section}
        >
          <SectionTitle>{t('club.estadio.anchors.gradas')}</SectionTitle>
          {stadium.plan ? (
            <>
              <StadiumPlanImage plan={stadium.plan} width={Math.max(240, width - spacing.md * 2)} />
              {stadium.plan.caption ? <MutedText>{stadium.plan.caption}</MutedText> : null}
              <MutedText>{t('club.estadio.zoomHint')}</MutedText>
            </>
          ) : (
            <MutedText>{t('club.estadio.planUnavailable')}</MutedText>
          )}
          <View accessibilityLabel={t('club.estadio.standsListA11y')} style={styles.standsList}>
            <TagList items={stadium.zones.map((zone) => zone.name)} />
          </View>
        </View>
      ) : null}

      {services.length > 0 ? (
        <View
          testID="estadio-section-servicios"
          onLayout={onSectionLayout('servicios')}
          style={styles.section}
        >
          <SectionTitle>{t('club.estadio.anchors.servicios')}</SectionTitle>
          <View style={styles.tiles}>
            {services.map((service) => (
              <ServiceTile key={service.id} service={service} />
            ))}
          </View>
        </View>
      ) : null}

      {timelineEntries.length > 0 ? (
        <View
          testID="estadio-section-historia"
          onLayout={onSectionLayout('historia')}
          style={styles.section}
        >
          <SectionTitle>{t('club.estadio.anchors.historia')}</SectionTitle>
          <StadiumTimeline entries={timelineEntries} />
        </View>
      ) : null}

      {photos.length > 0 ? (
        <View
          testID="estadio-section-galeria"
          onLayout={onSectionLayout('galeria')}
          style={styles.section}
        >
          <SectionTitle>{t('club.estadio.anchors.galeria')}</SectionTitle>
          {galleryCategories.length > 1 ? (
            <FilterBar
              accessibilityLabel={t('club.estadio.galleryFilterA11y')}
              allLabel={t('club.estadio.galleryAll')}
              clearLabel={t('common.clearFilters')}
              onChange={setCategory}
              options={galleryCategories.map((value) => ({
                value,
                label: t(`club.estadio.galleryCategories.${value}`),
              }))}
              testID="estadio-gallery-filter"
              value={category}
            />
          ) : null}
          <ImageCarousel photos={visiblePhotos} height={240} testID="estadio-gallery" />
        </View>
      ) : null}
    </Animated.ScrollView>
  );
}

/**
 * Plano oficial de sectores a ancho completo. Se puede ampliar con dos dedos o
 * con doble toque; el desplazamiento también necesita dos dedos para no pelear
 * con el scroll vertical de la ficha.
 */
function StadiumPlanImage({ plan, width }: { plan: MediaRefT; width: number }) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const reduceMotion = useReducedMotion();
  const [failed, setFailed] = useState(false);
  const ratio = plan.width && plan.height ? plan.width / plan.height : 1.45;
  const height = Math.round(width / ratio);

  const scale = useSharedValue(1);
  const savedScale = useSharedValue(1);
  const translateX = useSharedValue(0);
  const translateY = useSharedValue(0);
  const savedX = useSharedValue(0);
  const savedY = useSharedValue(0);

  const clamp = (value: number, limit: number) => {
    'worklet';
    return Math.min(limit, Math.max(-limit, value));
  };
  const animate = (target: number) => {
    'worklet';
    return reduceMotion ? target : withTiming(target, { duration: motion.standard });
  };
  const reset = () => {
    'worklet';
    scale.value = animate(1);
    translateX.value = animate(0);
    translateY.value = animate(0);
    savedScale.value = 1;
    savedX.value = 0;
    savedY.value = 0;
  };

  const pinch = Gesture.Pinch()
    .onUpdate((event) => {
      scale.value = Math.min(3, Math.max(1, savedScale.value * event.scale));
    })
    .onEnd(() => {
      savedScale.value = scale.value;
      if (scale.value <= 1.01) reset();
    });

  const pan = Gesture.Pan()
    .minPointers(2)
    .onUpdate((event) => {
      const limitX = Math.max(0, (width * (scale.value - 1)) / 2);
      const limitY = Math.max(0, (height * (scale.value - 1)) / 2);
      translateX.value = clamp(savedX.value + event.translationX, limitX);
      translateY.value = clamp(savedY.value + event.translationY, limitY);
    })
    .onEnd(() => {
      savedX.value = translateX.value;
      savedY.value = translateY.value;
    });

  const doubleTap = Gesture.Tap()
    .numberOfTaps(2)
    .onEnd(() => {
      if (scale.value > 1.01) {
        reset();
        return;
      }
      scale.value = animate(2);
      savedScale.value = 2;
    });

  const gesture = Gesture.Exclusive(doubleTap, Gesture.Simultaneous(pinch, pan));
  const style = useAnimatedStyle(() => ({
    transform: [
      { translateX: translateX.value },
      { translateY: translateY.value },
      { scale: scale.value },
    ],
  }));

  return (
    <View
      style={[styles.planFrame, { borderColor: colors.border, backgroundColor: colors.surface }]}
    >
      <GestureDetector gesture={gesture}>
        <Animated.View style={[{ width, height }, style]}>
          {failed ? (
            <View
              testID="estadio-plan-fallback"
              style={[styles.planFallback, { backgroundColor: colors.surface }]}
            >
              <Ionicons name="map-outline" size={34} color={colors.textMuted} />
              <Text style={{ color: colors.textMuted, ...text.body, textAlign: 'center' }}>
                {t('club.estadio.planFallback')}
              </Text>
            </View>
          ) : (
            <Image
              testID="estadio-plan-image"
              accessibilityLabel={t('club.estadio.planA11y')}
              cachePolicy="memory-disk"
              contentFit="contain"
              onError={() => setFailed(true)}
              source={{ uri: plan.url }}
              style={{ width, height }}
            />
          )}
        </Animated.View>
      </GestureDetector>
    </View>
  );
}

function StadiumTimeline({ entries }: { entries: StadiumTimelineEntry[] }) {
  const { colors } = useTheme();
  return (
    <View>
      {entries.map((entry, index) => (
        <View key={`${entry.year}-${entry.title}`} style={styles.timelineRow}>
          <View style={styles.timelineAxis}>
            <View style={[styles.timelineDot, { backgroundColor: colors.primary }]} />
            {index < entries.length - 1 ? (
              <View style={[styles.timelineLine, { backgroundColor: colors.border }]} />
            ) : null}
          </View>
          <View style={styles.timelineCopy}>
            <Text style={{ color: colors.primary, ...text.body, fontWeight: '800' }}>
              {entry.year}
            </Text>
            <Text style={{ color: colors.text, ...text.bodyLarge, fontWeight: '700' }}>
              {entry.title}
            </Text>
            {entry.detail ? (
              <Text style={{ color: colors.textMuted, ...text.body }}>{entry.detail}</Text>
            ) : null}
            {entry.photo ? (
              <PhotoImage
                accessibilityLabel={entry.photo.caption ?? entry.title}
                contentFit="cover"
                fallback={
                  <View style={styles.timelinePhotoFallback}>
                    <Ionicons name="image-outline" size={24} color={colors.textMuted} />
                  </View>
                }
                rounded={radius.md}
                style={styles.timelinePhoto}
                uri={entry.photo.url}
              />
            ) : null}
          </View>
        </View>
      ))}
    </View>
  );
}

function ServiceTile({ service }: { service: StadiumServiceT }) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const icon = SERVICE_ICONS[service.icon] ?? SERVICE_ICONS.other;
  const name = t(`club.estadio.serviceNames.${service.id}`, { defaultValue: service.name });
  return (
    <View
      accessible
      accessibilityLabel={[name, service.detail].filter(Boolean).join(': ')}
      style={[
        styles.tile,
        styles.serviceTile,
        { backgroundColor: colors.surface, borderColor: colors.border },
      ]}
    >
      <Ionicons name={icon} size={22} color={colors.primary} />
      <Text style={{ color: colors.text, ...text.body, fontWeight: '700' }}>{name}</Text>
      {service.detail ? (
        <Text style={{ color: colors.textMuted, ...text.caption }}>{service.detail}</Text>
      ) : null}
      {service.note ? (
        <Text style={{ color: colors.textMuted, ...text.caption }}>{service.note}</Text>
      ) : null}
    </View>
  );
}

function Tile({
  icon,
  label,
  value,
  wide = false,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  value: string | null | undefined;
  wide?: boolean;
}) {
  const { colors } = useTheme();
  if (!value) return null;
  return (
    <View
      accessible
      accessibilityLabel={`${label}: ${value}`}
      style={[
        styles.tile,
        {
          flexBasis: wide ? '100%' : '47%',
          backgroundColor: colors.surface,
          borderColor: colors.border,
        },
      ]}
    >
      <Ionicons name={icon} size={20} color={colors.primary} />
      <Text style={{ color: colors.textMuted, ...text.caption, fontWeight: '600' }}>{label}</Text>
      <Text style={{ color: colors.text, ...text.body }}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  content: { paddingBottom: spacing.xl },
  heroBlock: { padding: spacing.md, gap: spacing.md },
  stats: { flexDirection: 'row', gap: spacing.sm },
  mapRow: { flexDirection: 'row', gap: spacing.sm },
  mapButton: { flex: 1 },
  chipsBar: {
    minHeight: CHIPS_HEIGHT,
    justifyContent: 'center',
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  chips: { paddingHorizontal: spacing.md, gap: spacing.sm, alignItems: 'center' },
  chip: {
    minHeight: minTouch,
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
    borderRadius: radius.pill,
    borderWidth: StyleSheet.hairlineWidth,
  },
  section: { paddingHorizontal: spacing.md, paddingTop: spacing.lg, gap: spacing.md },
  tiles: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  tile: {
    minHeight: 72,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    gap: spacing.xs,
  },
  serviceTile: { flexBasis: '47%', flexGrow: 1 },
  planFrame: {
    overflow: 'hidden',
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
  },
  planFallback: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    padding: spacing.lg,
  },
  standsList: { gap: spacing.xs },
  timelineRow: { flexDirection: 'row', gap: spacing.sm, alignItems: 'flex-start' },
  timelineAxis: { width: 16, alignItems: 'center', alignSelf: 'stretch' },
  timelineDot: { width: 10, height: 10, borderRadius: 5, marginTop: spacing.xs },
  timelineLine: { width: 2, flex: 1, marginTop: spacing.xs },
  timelineCopy: { flex: 1, gap: spacing.xs, paddingBottom: spacing.lg },
  timelinePhoto: { width: 140, height: 96 },
  timelinePhotoFallback: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});
