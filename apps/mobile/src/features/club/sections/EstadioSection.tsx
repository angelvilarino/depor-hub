import { Ionicons } from '@expo/vector-icons';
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
import Animated from 'react-native-reanimated';
import { useTranslation } from 'react-i18next';
import Svg, { Circle, Line, Rect, Text as SvgText } from 'react-native-svg';
import { Button } from '@/components/Button';
import { Pressable } from '@/components/Pressable';
import {
  ConfidenceBadge,
  HeroHeader,
  PhotoGallery,
  StatCounter,
  Timeline,
} from '@/components/club/Editorial';
import { DetailSheet } from '@/components/design/DetailSheet';
import { EmptyState } from '@/components/StateViews';
import type { ClubT, StadiumServiceT, StadiumZoneT } from '@/data/schemas';
import { formatDate, formatSeats } from '@/features/club/logic';
import { openMapLocation } from '@/features/club/openMap';
import { minTouch, radius, spacing, text } from '@/theme/tokens';
import { useReducedMotion } from '@/theme/useReducedMotion';
import { useTheme } from '@/theme/useTheme';
import { openExternal } from '@/utils/openExternal';
import { MutedText, SectionTitle } from './ui';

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

/** Posición de cada grada en la ilustración esquemática (300 × 200). */
const PLAN_ZONES: Record<string, { x: number; y: number; width: number; height: number }> = {
  'tribuna-superior': { x: 40, y: 6, width: 220, height: 17 },
  'tribuna-inferior': { x: 50, y: 25, width: 200, height: 15 },
  'pabellon-superior': { x: 6, y: 50, width: 17, height: 100 },
  'pabellon-inferior': { x: 25, y: 60, width: 15, height: 80 },
  'preferencia-superior': { x: 277, y: 50, width: 17, height: 100 },
  'preferencia-inferior': { x: 260, y: 60, width: 15, height: 80 },
  'marathon-inferior': { x: 50, y: 160, width: 200, height: 15 },
  'marathon-superior': { x: 40, y: 177, width: 220, height: 17 },
};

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

export function EstadioSection({ club }: { club: ClubT }) {
  const { t, i18n } = useTranslation();
  const { colors } = useTheme();
  const { width } = useWindowDimensions();
  const reduceMotion = useReducedMotion();
  const [mapFailed, setMapFailed] = useState(false);
  const [active, setActive] = useState<AnchorId>('ficha');
  const [zone, setZone] = useState<StadiumZoneT | null>(null);
  const [category, setCategory] = useState<string>('all');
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
  const gallery = stadium.gallery.filter((item) => item.status === 'verified');
  const verifiedPhotos = (stadium.media.length > 0 ? stadium.media : gallery).filter(
    (media) => media.kind === 'photo' && media.status === 'verified',
  );
  const verifiedAlternatives = stadium.capacityAlternatives.filter((alternative) =>
    Boolean(alternative.sourceUrl),
  );
  const capacitySourceUrl = capacity?.sourceUrl;
  const services = stadium.services.filter((service) => service.status === 'verified');
  const serviceSourceUrl = services.find((service) => Boolean(service.sourceUrl))?.sourceUrl;
  const galleryCategories = GALLERY_CATEGORIES.filter((value) =>
    gallery.some((item) => item.category === value),
  );
  const visibleGallery =
    category === 'all' ? gallery : gallery.filter((item) => item.category === category);
  const timelineEntries = [
    ...(stadium.openedOn
      ? [
          {
            year: stadium.openedOn.slice(0, 4),
            title: t('club.estadio.inauguration'),
            detail: opened,
          },
        ]
      : []),
    ...stadium.renovations.map((detail) => ({
      year: detail.match(/^\d{4}/)?.[0] ?? t('club.estadio.unknownYear'),
      title: t('club.estadio.renovationEntry'),
      detail,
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
    ...(gallery.length > 0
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

  const openSource = (url: string) => {
    void openExternal(url).then((openedSource) => {
      if (!openedSource) Alert.alert(t('club.estadio.sourceError'));
    });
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
        <HeroHeader
          title={stadium.name}
          subtitle={stadium.address}
          icon="football-outline"
          image={verifiedPhotos[0]?.url}
          credit={verifiedPhotos[0]}
          chips={[stadium.dimensions, stadium.pitch].filter((chip): chip is string => !!chip)}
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
            <ConfidenceBadge
              label={t('club.estadio.capacityConfidence')}
              status={capacity.status}
            />
            {capacitySourceUrl ? (
              <Button
                label={t('club.estadio.capacitySource', {
                  confidence: t(`common.confidenceLevel.${capacity.confidence}`),
                })}
                variant="secondary"
                onPress={() => openSource(capacitySourceUrl)}
              />
            ) : null}
          </View>
        ) : (
          <MutedText>{t('club.estadio.noCapacity')}</MutedText>
        )}

        {coordinates ? (
          <Button label={t('club.estadio.visit')} onPress={() => void openMap()} />
        ) : null}
        {mapFailed ? <MutedText>{t('club.estadio.mapError')}</MutedText> : null}

        {verifiedAlternatives.length > 0 ? (
          <View style={{ gap: spacing.sm }}>
            <Text style={{ color: colors.text, ...text.bodyLarge, fontWeight: '700' }}>
              {t('club.estadio.capacityAlternatives')}
            </Text>
            {verifiedAlternatives.map((alternative) => {
              const sourceUrl = alternative.sourceUrl;
              return (
                <View key={`${alternative.label}-${alternative.total}`} style={{ gap: spacing.xs }}>
                  <Text style={{ color: colors.text, fontWeight: '700' }}>
                    {alternative.label} · {formatSeats(alternative.total, locale)}
                  </Text>
                  {alternative.note ? <MutedText>{alternative.note}</MutedText> : null}
                  <ConfidenceBadge
                    label={t('club.estadio.capacityConfidence')}
                    status={alternative.status}
                  />
                  {sourceUrl ? (
                    <Button
                      label={t('club.estadio.alternativeSource')}
                      variant="secondary"
                      onPress={() => openSource(sourceUrl)}
                    />
                  ) : null}
                </View>
              );
            })}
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
          <StadiumPlan
            zones={stadium.zones}
            width={Math.max(240, width - spacing.md * 2)}
            selectedId={zone?.id ?? null}
            onSelect={setZone}
          />
          <MutedText>{t('club.estadio.planHint')}</MutedText>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.zoneChips}
          >
            {stadium.zones.map((item) => (
              <Pressable
                key={item.id}
                accessibilityRole="button"
                accessibilityLabel={t('club.estadio.zoneA11y', { name: item.name })}
                accessibilityState={{ selected: zone?.id === item.id }}
                onPress={() => setZone(item)}
                style={[
                  styles.zoneChip,
                  {
                    backgroundColor: colors.surface,
                    borderColor: zone?.id === item.id ? colors.primary : colors.border,
                  },
                ]}
              >
                <Text style={{ color: colors.text, ...text.body }}>{item.name}</Text>
              </Pressable>
            ))}
          </ScrollView>
          {stadium.planUrl ? (
            <Button
              label={t('club.estadio.planOpen')}
              variant="secondary"
              onPress={() => openSource(stadium.planUrl!)}
            />
          ) : null}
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
          <MutedText>{t('club.estadio.servicesNote')}</MutedText>
          {serviceSourceUrl ? (
            <Button
              label={t('club.estadio.servicesSource')}
              variant="secondary"
              onPress={() => openSource(serviceSourceUrl)}
            />
          ) : null}
        </View>
      ) : null}

      {timelineEntries.length > 0 ? (
        <View
          testID="estadio-section-historia"
          onLayout={onSectionLayout('historia')}
          style={styles.section}
        >
          <SectionTitle>{t('club.estadio.anchors.historia')}</SectionTitle>
          <Timeline entries={timelineEntries} />
        </View>
      ) : null}

      {gallery.length > 0 ? (
        <View
          testID="estadio-section-galeria"
          onLayout={onSectionLayout('galeria')}
          style={styles.section}
        >
          <SectionTitle>{t('club.estadio.anchors.galeria')}</SectionTitle>
          {galleryCategories.length > 1 ? (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.zoneChips}
              accessibilityLabel={t('club.estadio.galleryFilterA11y')}
            >
              {(['all', ...galleryCategories] as const).map((value) => {
                const selected = category === value;
                return (
                  <Pressable
                    key={value}
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                    onPress={() => setCategory(value)}
                    style={[
                      styles.filterChip,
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
                      {value === 'all'
                        ? t('club.estadio.galleryAll')
                        : t(`club.estadio.galleryCategories.${value}`)}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          ) : null}
          <PhotoGallery photos={visibleGallery} />
          <MutedText>{t('club.estadio.galleryNote')}</MutedText>
        </View>
      ) : null}

      <DetailSheet
        visible={zone !== null}
        onClose={() => setZone(null)}
        title={zone?.name ?? ''}
        testID="estadio-zone-sheet"
      >
        {zone ? (
          <View style={{ gap: spacing.sm }}>
            <Text style={{ color: colors.text, ...text.bodyLarge }}>
              {t('club.estadio.zoneTier', {
                tier: t(`club.estadio.tiers.${zone.tier}`),
              })}
            </Text>
            <MutedText>{t('club.estadio.zoneSheetNote')}</MutedText>
          </View>
        ) : null}
      </DetailSheet>
    </Animated.ScrollView>
  );
}

function StadiumPlan({
  zones,
  width,
  selectedId,
  onSelect,
}: {
  zones: StadiumZoneT[];
  width: number;
  selectedId: string | null;
  onSelect: (zone: StadiumZoneT) => void;
}) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const height = Math.round(width * 0.66);
  return (
    <View style={styles.planFrame}>
      <Svg
        width={width}
        height={height}
        viewBox="0 0 300 200"
        accessibilityLabel={t('club.estadio.planA11y')}
      >
        <Rect x={0} y={0} width={300} height={200} rx={12} fill={colors.background} />
        <Rect
          x={54}
          y={40}
          width={192}
          height={120}
          rx={4}
          fill={colors.surface}
          stroke={colors.border}
          strokeWidth={2}
        />
        <Line x1={150} y1={40} x2={150} y2={160} stroke={colors.border} strokeWidth={2} />
        <Circle cx={150} cy={100} r={18} fill="none" stroke={colors.border} strokeWidth={2} />
        <Rect
          x={54}
          y={76}
          width={16}
          height={48}
          fill="none"
          stroke={colors.border}
          strokeWidth={2}
        />
        <Rect
          x={230}
          y={76}
          width={16}
          height={48}
          fill="none"
          stroke={colors.border}
          strokeWidth={2}
        />
        {zones.map((zone) => {
          const box = PLAN_ZONES[zone.id];
          if (!box) return null;
          const selected = selectedId === zone.id;
          return (
            <Rect
              key={zone.id}
              x={box.x}
              y={box.y}
              width={box.width}
              height={box.height}
              rx={4}
              fill={selected ? colors.primary : colors.surface}
              stroke={colors.primary}
              strokeWidth={selected ? 2.5 : 1.5}
              onPress={() => onSelect(zone)}
              accessible
              accessibilityLabel={t('club.estadio.zoneA11y', { name: zone.name })}
              testID={`estadio-plan-zone-${zone.id}`}
            />
          );
        })}
        <SvgText
          x={150}
          y={18}
          fill={colors.textMuted}
          fontSize={text.caption.fontSize}
          textAnchor="middle"
        >
          {t('club.estadio.stands.tribuna')}
        </SvgText>
        <SvgText
          x={150}
          y={193}
          fill={colors.textMuted}
          fontSize={text.caption.fontSize}
          textAnchor="middle"
        >
          {t('club.estadio.stands.marathon')}
        </SvgText>
        <SvgText
          x={14}
          y={100}
          fill={colors.textMuted}
          fontSize={text.caption.fontSize}
          textAnchor="middle"
          rotation={-90}
          originX={14}
          originY={100}
        >
          {t('club.estadio.stands.pabellon')}
        </SvgText>
        <SvgText
          x={286}
          y={100}
          fill={colors.textMuted}
          fontSize={text.caption.fontSize}
          textAnchor="middle"
          rotation={90}
          originX={286}
          originY={100}
        >
          {t('club.estadio.stands.preferencia')}
        </SvgText>
      </Svg>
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
  planFrame: { alignItems: 'center', overflow: 'hidden', borderRadius: radius.lg },
  zoneChips: { gap: spacing.sm },
  zoneChip: {
    minHeight: minTouch,
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
    borderRadius: radius.pill,
    borderWidth: StyleSheet.hairlineWidth,
  },
  filterChip: {
    minHeight: minTouch,
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
    borderRadius: radius.pill,
    borderWidth: StyleSheet.hairlineWidth,
  },
});
