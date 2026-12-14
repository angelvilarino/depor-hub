import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useMemo, useState } from 'react';
import {
  FlatList,
  Modal,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  PanResponder,
  type StyleProp,
  StyleSheet,
  Text,
  View,
  type ViewStyle,
  useWindowDimensions,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { Pressable } from '@/components/Pressable';
import { ConfidenceBadge, MediaCredit } from '@/components/club/Editorial';
import type { MediaRefT } from '@/data/schemas';
import { imageTokens, minTouch, radius, spacing, text } from '@/theme/tokens';
import { useReducedMotion } from '@/theme/useReducedMotion';
import { useTheme } from '@/theme/useTheme';

type IconName = React.ComponentProps<typeof Ionicons>['name'];

export type GalleryPhoto = MediaRefT & { caption?: string | null };

export function PhotoViewerModal({
  photos,
  initialIndex,
  onClose,
}: {
  photos: GalleryPhoto[];
  initialIndex: number | null;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const { width, height } = useWindowDimensions();
  const reduceMotion = useReducedMotion();
  const [offset, setOffset] = useState(0);
  const count = photos.length;
  const index =
    initialIndex !== null && count > 0 ? (((initialIndex + offset) % count) + count) % count : 0;
  const handleClose = () => {
    setOffset(0);
    onClose();
  };

  const selected = initialIndex !== null ? (photos[index] ?? null) : null;
  // Deslizar también cambia de foto, además de las flechas y el contador.
  const swipe = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_event, gesture) =>
          Math.abs(gesture.dx) > 12 && Math.abs(gesture.dx) > Math.abs(gesture.dy),
        onPanResponderRelease: (_event, gesture) => {
          if (gesture.dx <= -40) setOffset((prev) => prev + 1);
          else if (gesture.dx >= 40) setOffset((prev) => prev - 1);
        },
      }),
    [],
  );

  return (
    <Modal
      visible={selected !== null}
      transparent
      animationType={reduceMotion ? 'none' : 'fade'}
      presentationStyle="overFullScreen"
      onRequestClose={handleClose}
    >
      <View style={styles.viewerBackdrop}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('common.close')}
          testID="club-photo-fullscreen-close"
          onPress={handleClose}
          style={StyleSheet.absoluteFill}
        />
        {selected ? (
          <View
            accessibilityViewIsModal
            onAccessibilityEscape={handleClose}
            testID="club-photo-fullscreen-viewer"
            style={[styles.viewerContent, { width, height: height * 0.88 }]}
          >
            <View {...swipe.panHandlers} style={styles.viewerSwipe}>
              <ViewerImage
                key={selected.url}
                photo={selected}
                width={width - spacing.lg * 2}
                height={height * 0.6}
              />
              {selected.caption ? (
                <Text style={styles.viewerCaption}>{selected.caption}</Text>
              ) : null}
              <MediaCredit media={selected} />
              {photos.length > 1 ? (
                <View style={styles.viewerPager}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={t('club.carousel.previous')}
                    testID="viewer-prev"
                    onPress={() => setOffset((prev) => prev - 1)}
                    style={styles.viewerNavBtn}
                  >
                    <Ionicons name="chevron-back" size={22} color={imageTokens.text} />
                  </Pressable>
                  <Text testID="viewer-counter" style={styles.viewerCounter}>
                    {index + 1}/{photos.length}
                  </Text>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={t('club.carousel.next')}
                    testID="viewer-next"
                    onPress={() => setOffset((prev) => prev + 1)}
                    style={styles.viewerNavBtn}
                  >
                    <Ionicons name="chevron-forward" size={22} color={imageTokens.text} />
                  </Pressable>
                </View>
              ) : null}
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('common.close')}
                testID="club-photo-fullscreen-close-action"
                onPress={handleClose}
                style={styles.viewerClose}
              >
                <Ionicons name="close" size={24} color={imageTokens.text} />
                <Text style={{ color: imageTokens.text, fontWeight: '700' }}>
                  {t('common.close')}
                </Text>
              </Pressable>
            </View>
          </View>
        ) : null}
      </View>
    </Modal>
  );
}

function ViewerImage({
  photo,
  width,
  height,
}: {
  photo: MediaRefT;
  width: number;
  height: number;
}) {
  const [failed, setFailed] = useState(false);
  return failed ? (
    <View testID="viewer-image-fallback" style={[styles.viewerFallback, { width, height }]}>
      <Ionicons name="image-outline" size={44} color={imageTokens.text} />
    </View>
  ) : (
    <Image
      source={{ uri: photo.url }}
      onError={() => setFailed(true)}
      contentFit="contain"
      cachePolicy="memory-disk"
      recyclingKey={photo.url}
      style={{ width, height }}
    />
  );
}

export function ImageCarousel({
  photos,
  height = 200,
  testID = 'image-carousel',
}: {
  photos: GalleryPhoto[];
  height?: number;
  testID?: string;
}) {
  const { colors } = useTheme();
  const { t } = useTranslation();
  const { width: windowWidth } = useWindowDimensions();
  const usable = photos.filter((photo) => photo.kind === 'photo');
  const [currentIndex, setCurrentIndex] = useState(0);
  const [viewerIndex, setViewerIndex] = useState<number | null>(null);
  const slideWidth = Math.max(240, windowWidth - spacing.md * 2);
  const activeIndex = Math.min(currentIndex, Math.max(0, usable.length - 1));

  if (usable.length === 0) return null;

  const onMomentumEnd = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const offsetX = event.nativeEvent.contentOffset.x;
    const next = Math.round(offsetX / slideWidth);
    setCurrentIndex(Math.max(0, Math.min(next, usable.length - 1)));
  };

  return (
    <View testID={testID} style={{ gap: spacing.xs }}>
      <View style={styles.carouselWrapper}>
        <FlatList
          key={`carousel-${usable.length}`}
          horizontal
          pagingEnabled
          data={usable}
          keyExtractor={(item, idx) => `${item.url}-${idx}`}
          showsHorizontalScrollIndicator={false}
          decelerationRate="fast"
          snapToInterval={slideWidth}
          getItemLayout={(_, index) => ({
            length: slideWidth,
            offset: slideWidth * index,
            index,
          })}
          initialNumToRender={2}
          windowSize={3}
          onMomentumScrollEnd={onMomentumEnd}
          renderItem={({ item, index }) => (
            <CarouselSlide
              photo={item}
              width={slideWidth}
              height={height}
              label={t('club.viewImage', {
                name: item.caption ?? item.credit ?? item.author ?? `${index + 1}`,
              })}
              onPress={() => setViewerIndex(index)}
            />
          )}
        />
        {usable.length > 1 ? (
          <View testID="carousel-counter" style={styles.counterBadge}>
            <Text style={styles.counterText}>
              {activeIndex + 1}/{usable.length}
            </Text>
          </View>
        ) : null}
      </View>

      {usable.length > 1 ? (
        <View style={styles.dots} accessibilityElementsHidden>
          {usable.map((item, index) => (
            <View
              key={`${item.url}-dot-${index}`}
              style={[
                styles.dot,
                {
                  backgroundColor: index === activeIndex ? colors.primary : colors.border,
                  width: index === activeIndex ? 16 : 6,
                },
              ]}
            />
          ))}
        </View>
      ) : null}

      <PhotoViewerModal
        photos={usable}
        initialIndex={viewerIndex}
        onClose={() => setViewerIndex(null)}
      />
    </View>
  );
}

function CarouselSlide({
  photo,
  width,
  height,
  label,
  onPress,
}: {
  photo: GalleryPhoto;
  width: number;
  height: number;
  label: string;
  onPress: () => void;
}) {
  const { colors } = useTheme();
  const [failed, setFailed] = useState(false);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={[
        styles.slide,
        { width, height, borderColor: colors.border, backgroundColor: colors.surface },
      ]}
    >
      {!failed ? (
        <Image
          testID="carousel-slide-image"
          source={{ uri: photo.url }}
          onError={() => setFailed(true)}
          contentFit="cover"
          cachePolicy="memory-disk"
          recyclingKey={photo.url}
          priority="low"
          style={StyleSheet.absoluteFill}
        />
      ) : (
        <View testID="carousel-image-fallback" style={styles.slideFallback}>
          <Ionicons name="image-outline" size={32} color={colors.textMuted} />
        </View>
      )}
      <MediaCredit media={photo} />
    </Pressable>
  );
}

export function InfoCard({
  icon,
  title,
  description,
  badge,
  status,
  statusLabel,
  media,
  onPress,
  testID,
  style,
}: {
  icon: IconName;
  title: string;
  description?: string | null;
  badge?: string | null;
  status?: string;
  statusLabel?: string;
  media?: MediaRefT | null;
  onPress?: () => void;
  testID?: string;
  style?: StyleProp<ViewStyle>;
}) {
  const { colors } = useTheme();
  const { t } = useTranslation();
  const [expanded, setExpanded] = useState(false);
  const [thumbFailed, setThumbFailed] = useState(false);
  const canExpand = Boolean(description && description.length > 110);

  const body = (
    <View
      style={[styles.infoCard, { backgroundColor: colors.surface, borderColor: colors.border }]}
    >
      {media && media.kind === 'photo' ? (
        <View style={[styles.infoThumb, { backgroundColor: colors.background }]}>
          {!thumbFailed ? (
            <Image
              source={{ uri: media.url }}
              onError={() => setThumbFailed(true)}
              contentFit="cover"
              cachePolicy="memory-disk"
              recyclingKey={media.url}
              style={StyleSheet.absoluteFill}
            />
          ) : (
            <Ionicons name="image-outline" size={24} color={colors.textMuted} />
          )}
        </View>
      ) : null}
      <View style={styles.infoHeader}>
        <View style={[styles.infoIconBox, { backgroundColor: colors.background }]}>
          <Ionicons name={icon} size={20} color={colors.primary} />
        </View>
        <View style={{ flex: 1, gap: spacing.xs / 2 }}>
          {badge ? (
            <Text style={{ color: colors.primary, ...text.caption, fontWeight: '700' }}>
              {badge}
            </Text>
          ) : null}
          <Text style={{ color: colors.text, ...text.bodyLarge, fontWeight: '700' }}>{title}</Text>
        </View>
      </View>
      {description ? (
        <Text
          numberOfLines={expanded ? undefined : 3}
          style={{ color: colors.textMuted, ...text.body }}
        >
          {description}
        </Text>
      ) : null}
      {canExpand ? (
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ expanded }}
          onPress={() => setExpanded((prev) => !prev)}
          style={styles.expandBtn}
        >
          <Text style={{ color: colors.primary, ...text.caption, fontWeight: '700' }}>
            {expanded ? t('club.less') : t('club.more')}
          </Text>
        </Pressable>
      ) : null}
      {status && status !== 'verified' ? (
        <ConfidenceBadge label={statusLabel ?? title} status={status} />
      ) : null}
    </View>
  );

  if (!onPress) {
    return (
      <View testID={testID} style={style}>
        {body}
      </View>
    );
  }
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={title}
      onPress={onPress}
      style={style}
    >
      {body}
    </Pressable>
  );
}

export function ServiceChip({ icon, label }: { icon: IconName; label: string }) {
  const { colors } = useTheme();
  return (
    <View
      style={[styles.serviceChip, { backgroundColor: colors.surface, borderColor: colors.border }]}
    >
      <Ionicons name={icon} size={16} color={colors.primary} />
      <Text style={{ color: colors.text, ...text.body, fontWeight: '600' }}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  carouselWrapper: { position: 'relative' },
  slide: {
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  slideFallback: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  counterBadge: {
    position: 'absolute',
    bottom: spacing.sm,
    right: spacing.sm,
    backgroundColor: imageTokens.scrim,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs / 2,
  },
  counterText: { color: imageTokens.text, ...text.caption, fontWeight: '700' },
  dots: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: spacing.xs,
    paddingTop: spacing.xs / 2,
  },
  dot: { height: 6, borderRadius: 3 },
  viewerBackdrop: {
    flex: 1,
    backgroundColor: imageTokens.backdrop,
    justifyContent: 'center',
    alignItems: 'center',
  },
  viewerContent: {
    justifyContent: 'center',
    alignItems: 'center',
    gap: spacing.md,
  },
  viewerSwipe: { alignItems: 'center', gap: spacing.md },
  viewerCaption: {
    color: imageTokens.text,
    ...text.body,
    textAlign: 'center',
    paddingHorizontal: spacing.lg,
  },
  viewerFallback: { alignItems: 'center', justifyContent: 'center' },
  viewerPager: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  viewerNavBtn: {
    minWidth: minTouch,
    minHeight: minTouch,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.pill,
    backgroundColor: imageTokens.scrim,
  },
  viewerCounter: { color: imageTokens.text, ...text.body, fontWeight: '700' },
  viewerClose: {
    minWidth: minTouch,
    minHeight: minTouch,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
  },
  infoCard: {
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    padding: spacing.md,
    gap: spacing.sm,
  },
  infoThumb: {
    height: 112,
    borderRadius: radius.sm,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  infoIconBox: {
    width: 36,
    height: 36,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  expandBtn: {
    minHeight: minTouch,
    justifyContent: 'center',
    alignSelf: 'flex-start',
  },
  serviceChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs + 2,
    borderRadius: radius.pill,
    borderWidth: StyleSheet.hairlineWidth,
  },
});
