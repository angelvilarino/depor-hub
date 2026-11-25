import { Ionicons } from '@expo/vector-icons';
import { useCallback, useRef, useState } from 'react';
import {
  FlatList,
  Modal,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { Pressable } from '@/components/Pressable';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/Button';
import { ClubImage } from '@/components/club/ClubImage';
import { MediaCredit } from '@/components/club/Editorial';
import { Card } from '@/components/Screen';
import { EmptyState } from '@/components/StateViews';
import type { ClubT, CrestVersionT } from '@/data/schemas';
import { crestAxisSegments, crestYearRange, decadeLabel } from '@/features/club/logic';
import { imageTokens, minTouch, motion, radius, spacing, text } from '@/theme/tokens';
import { useReducedMotion } from '@/theme/useReducedMotion';
import { useTheme } from '@/theme/useTheme';

export function EscudoSection({ club }: { club: ClubT }) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const { width, height } = useWindowDimensions();
  const reduceMotion = useReducedMotion();
  const crests = club.crests;
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [modalOpen, setModalOpen] = useState(false);
  const carouselRef = useRef<FlatList<CrestVersionT>>(null);
  const modalRef = useRef<FlatList<CrestVersionT>>(null);

  const cardWidth = Math.max(140, Math.min(210, Math.round(width * 0.52)));
  const interval = cardWidth + spacing.sm;
  const side = Math.max(spacing.md, (width - cardWidth) / 2);
  const imageSize = cardWidth - spacing.lg;
  const modalSize = Math.max(180, Math.min(width - spacing.lg * 2, height - 300, 560));
  const currentYear = new Date().getFullYear();
  const segments = crestAxisSegments(crests, currentYear);
  const selected = crests[selectedIndex] ?? crests[0];

  const selectIndex = useCallback(
    (index: number) => {
      const clamped = Math.max(0, Math.min(crests.length - 1, index));
      setSelectedIndex(clamped);
      carouselRef.current?.scrollToOffset({
        offset: clamped * interval,
        animated: !reduceMotion,
      });
    },
    [crests.length, interval, reduceMotion],
  );

  const handleScroll = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      const index = Math.round(event.nativeEvent.contentOffset.x / interval);
      const clamped = Math.max(0, Math.min(crests.length - 1, index));
      setSelectedIndex((previous) => (previous === clamped ? previous : clamped));
    },
    [crests.length, interval],
  );

  if (!selected) {
    return <EmptyState message={t('club.escudo.empty')} />;
  }

  const selectedYears = crestYearRange(selected, t('club.escudo.present'));
  const selectedName = t('club.escudo.versionName', { years: selectedYears });
  const selectedDecade = decadeLabel(Math.floor(selected.yearFrom / 10) * 10);
  const firstYear = crests[0]?.yearFrom;
  const lastYear = currentYear;

  return (
    <View style={{ gap: spacing.md }}>
      <View style={styles.carouselBlock}>
        <FlatList
          ref={carouselRef}
          data={crests}
          keyExtractor={(item) => item.id}
          horizontal
          showsHorizontalScrollIndicator={false}
          snapToInterval={interval}
          decelerationRate="fast"
          disableIntervalMomentum
          scrollEventThrottle={16}
          onScroll={handleScroll}
          ListHeaderComponent={<View style={{ width: side }} />}
          ListFooterComponent={<View style={{ width: side }} />}
          contentContainerStyle={{ gap: spacing.sm }}
          renderItem={({ item, index }) => {
            const years = crestYearRange(item, t('club.escudo.present'));
            const isSelected = index === selectedIndex;
            return (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('club.escudo.openVersion', { years })}
                accessibilityState={{ selected: isSelected }}
                onPress={() => {
                  selectIndex(index);
                  setModalOpen(true);
                }}
                style={[
                  styles.carouselCard,
                  {
                    width: cardWidth,
                    backgroundColor: colors.surface,
                    borderColor: isSelected ? colors.primary : colors.border,
                    borderWidth: isSelected ? 2 : StyleSheet.hairlineWidth,
                  },
                ]}
              >
                <ClubImage
                  path={item.image}
                  thumbnailPath={item.thumbnail}
                  label={t('club.escudo.versionName', { years })}
                  width={imageSize}
                  height={imageSize}
                  testID={`crest-card-${item.id}`}
                />
                <Text
                  numberOfLines={1}
                  style={{ color: isSelected ? colors.text : colors.textMuted, ...text.caption }}
                >
                  {years}
                </Text>
              </Pressable>
            );
          }}
        />

        <View style={styles.navigation}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('club.escudo.previous')}
            accessibilityState={{ disabled: selectedIndex === 0 }}
            disabled={selectedIndex === 0}
            onPress={() => selectIndex(selectedIndex - 1)}
            style={[
              styles.navButton,
              { borderColor: colors.border, opacity: selectedIndex === 0 ? 0.4 : 1 },
            ]}
          >
            <Ionicons name="chevron-back" size={22} color={colors.text} />
          </Pressable>
          <Text
            accessibilityLiveRegion="polite"
            style={{ color: colors.textMuted, ...text.body, fontVariant: ['tabular-nums'] }}
          >
            {t('club.escudo.position', {
              current: selectedIndex + 1,
              total: crests.length,
            })}
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('club.escudo.next')}
            accessibilityState={{ disabled: selectedIndex === crests.length - 1 }}
            disabled={selectedIndex === crests.length - 1}
            onPress={() => selectIndex(selectedIndex + 1)}
            style={[
              styles.navButton,
              {
                borderColor: colors.border,
                opacity: selectedIndex === crests.length - 1 ? 0.4 : 1,
              },
            ]}
          >
            <Ionicons name="chevron-forward" size={22} color={colors.text} />
          </Pressable>
        </View>
      </View>

      <View
        accessible
        accessibilityLabel={t('club.escudo.axisA11y', { from: firstYear, to: lastYear })}
        style={styles.axis}
      >
        <View style={styles.axisLabels}>
          <Text style={{ color: colors.textMuted, ...text.caption }}>{firstYear}</Text>
          <Text style={{ color: colors.primary, ...text.caption, fontWeight: '700' }}>
            {selectedDecade}
          </Text>
          <Text style={{ color: colors.textMuted, ...text.caption }}>{lastYear}</Text>
        </View>
        <View style={styles.axisTrack}>
          {segments.map((segment) => {
            const isSelected = segment.crest.id === selected.id;
            return (
              <View
                key={segment.crest.id}
                style={[
                  styles.axisSegment,
                  {
                    flexGrow: segment.duration,
                    backgroundColor: isSelected ? colors.primary : colors.border,
                    opacity: isSelected ? 1 : 0.7,
                  },
                ]}
              />
            );
          })}
        </View>
        <Text style={{ color: colors.textMuted, ...text.caption }}>{t('club.escudo.axisHint')}</Text>
      </View>

      <Card>
        <View style={styles.detailHeader}>
          <View style={{ flex: 1, gap: spacing.xs }}>
            <Text
              accessibilityRole="header"
              style={{ color: colors.text, ...text.title, fontWeight: '800' }}
            >
              {selectedYears}
            </Text>
            <View
              style={[styles.decadeBadge, { backgroundColor: colors.background }]}
            >
              <Ionicons name="time-outline" size={16} color={colors.primary} />
              <Text style={{ color: colors.primary, ...text.caption, fontWeight: '700' }}>
                {t('club.escudo.featuredDecade', { decade: selectedDecade })}
              </Text>
            </View>
          </View>
          <ClubImage
            path={selected.image}
            thumbnailPath={selected.thumbnail}
            label={selectedName}
            width={112}
            height={112}
            testID="crest-detail-image"
          />
        </View>
        {selected.description ? (
          <Text style={{ color: colors.text, ...text.bodyLarge, lineHeight: 22 }}>
            {selected.description}
          </Text>
        ) : null}
        {selected.media ? <MediaCredit media={selected.media} inline /> : null}
        <Button
          label={t('club.escudo.openFullscreen')}
          onPress={() => setModalOpen(true)}
        />
      </Card>

      <Modal
        visible={modalOpen}
        transparent
        animationType={reduceMotion ? 'none' : 'fade'}
        onRequestClose={() => setModalOpen(false)}
        presentationStyle="overFullScreen"
      >
        <View style={styles.backdrop}>
          <View
            accessibilityViewIsModal
            testID="crest-fullscreen-viewer"
            style={styles.fullscreenViewer}
          >
            <View style={styles.modalHeader}>
              <Text
                accessibilityLiveRegion="polite"
                style={{ color: imageTokens.text, ...text.body, fontVariant: ['tabular-nums'] }}
              >
                {t('club.escudo.position', {
                  current: selectedIndex + 1,
                  total: crests.length,
                })}
              </Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('common.close')}
                onPress={() => setModalOpen(false)}
                style={styles.closeButton}
              >
                <Ionicons name="close" size={26} color={imageTokens.text} />
              </Pressable>
            </View>

            <FlatList
              ref={modalRef}
              key={`crest-modal-${selectedIndex}`}
              data={crests}
              keyExtractor={(item) => item.id}
              horizontal
              pagingEnabled
              showsHorizontalScrollIndicator={false}
              initialScrollIndex={selectedIndex}
              getItemLayout={(_, index) => ({
                length: width,
                offset: width * index,
                index,
              })}
              onMomentumScrollEnd={(event) => {
                const index = Math.round(event.nativeEvent.contentOffset.x / width);
                const clamped = Math.max(0, Math.min(crests.length - 1, index));
                setSelectedIndex(clamped);
              }}
              renderItem={({ item }) => {
                const years = crestYearRange(item, t('club.escudo.present'));
                return (
                  <View style={[styles.modalPage, { width }]}>
                    <ZoomableCrest
                      crest={item}
                      size={modalSize}
                      label={t('club.escudo.zoomHint')}
                      imageLabel={t('club.escudo.versionName', { years })}
                    />
                  </View>
                );
              }}
            />

            <View style={styles.modalFooter}>
              <Text
                accessibilityRole="header"
                style={{ color: imageTokens.text, ...text.subtitle, fontWeight: '800' }}
              >
                {selectedYears}
              </Text>
              {selected.description ? (
                <Text numberOfLines={3} style={{ color: imageTokens.muted, ...text.body }}>
                  {selected.description}
                </Text>
              ) : null}
              <Text style={{ color: imageTokens.muted, ...text.caption }}>
                {t('club.escudo.swipeHint')}
              </Text>
              <Button label={t('common.close')} onPress={() => setModalOpen(false)} />
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

function ZoomableCrest({
  crest,
  size,
  label,
  imageLabel,
}: {
  crest: CrestVersionT;
  size: number;
  label: string;
  imageLabel: string;
}) {
  const reduceMotion = useReducedMotion();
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

  const pinch = Gesture.Pinch()
    .onUpdate((event) => {
      scale.value = Math.min(4, Math.max(1, savedScale.value * event.scale));
    })
    .onEnd(() => {
      savedScale.value = scale.value;
      if (scale.value <= 1.01) {
        scale.value = animate(1);
        translateX.value = animate(0);
        translateY.value = animate(0);
        savedX.value = 0;
        savedY.value = 0;
      }
    });

  const pan = Gesture.Pan()
    .minPointers(2)
    .onUpdate((event) => {
      const limit = (size * (scale.value - 1)) / 2;
      translateX.value = clamp(savedX.value + event.translationX, Math.max(0, limit));
      translateY.value = clamp(savedY.value + event.translationY, Math.max(0, limit));
    })
    .onEnd(() => {
      savedX.value = translateX.value;
      savedY.value = translateY.value;
    });

  const doubleTap = Gesture.Tap()
    .numberOfTaps(2)
    .onEnd(() => {
      if (scale.value > 1.01) {
        scale.value = animate(1);
        translateX.value = animate(0);
        translateY.value = animate(0);
        savedScale.value = 1;
        savedX.value = 0;
        savedY.value = 0;
      } else {
        scale.value = animate(2);
        savedScale.value = 2;
      }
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
    <GestureDetector gesture={gesture}>
      <Animated.View style={[styles.zoomFrame, { width: size, height: size }, style]}>
        <ClubImage
          path={crest.image}
          label={`${imageLabel}. ${label}`}
          width={size}
          height={size}
          testID={`crest-zoom-${crest.id}`}
        />
      </Animated.View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  carouselBlock: { gap: spacing.sm },
  carouselCard: {
    minHeight: minTouch,
    padding: spacing.sm,
    borderRadius: radius.lg,
    alignItems: 'center',
    gap: spacing.xs,
  },
  navigation: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.lg,
  },
  navButton: {
    width: minTouch,
    height: minTouch,
    borderRadius: radius.pill,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  axis: { gap: spacing.xs },
  axisLabels: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  axisTrack: {
    flexDirection: 'row',
    height: 10,
    gap: spacing.xs,
    borderRadius: radius.pill,
    overflow: 'hidden',
  },
  axisSegment: { flexBasis: 0, minWidth: 3, borderRadius: radius.pill },
  detailHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  decadeBadge: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: radius.pill,
  },
  backdrop: { flex: 1, backgroundColor: imageTokens.backdrop },
  fullscreenViewer: { flex: 1 },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingTop: spacing.lg,
    paddingBottom: spacing.sm,
  },
  closeButton: {
    width: minTouch,
    height: minTouch,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalPage: { alignItems: 'center', justifyContent: 'center', paddingVertical: spacing.sm },
  zoomFrame: { borderRadius: radius.lg, overflow: 'hidden' },
  modalFooter: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xl,
    gap: spacing.sm,
  },
});
