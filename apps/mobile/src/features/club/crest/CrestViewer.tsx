import { Ionicons } from '@expo/vector-icons';
import { useRef } from 'react';
import { FlatList, Modal, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useTranslation } from 'react-i18next';
import { Pressable } from '@/components/Pressable';
import { ClubImage } from '@/components/club/ClubImage';
import type { CrestVersionT } from '@/data/schemas';
import { crestYearRange } from '@/features/club/logic';
import { useReducedMotion } from '@/theme/useReducedMotion';
import { imageTokens, minTouch, motion, radius, spacing, text, typography } from '@/theme/tokens';

type Props = {
  visible: boolean;
  crests: CrestVersionT[];
  selectedIndex: number;
  onSelect: (index: number) => void;
  onClose: () => void;
  reduceMotion: boolean;
};

/**
 * Visor a pantalla completa con paginación, zoom por pellizco, doble toque y
 * cierre accesible. Solo usa la imagen de detalle (PNG 512) y no pinta créditos.
 */
export function CrestViewer({
  visible,
  crests,
  selectedIndex,
  onSelect,
  onClose,
  reduceMotion,
}: Props) {
  const { t } = useTranslation();
  const { width, height } = useWindowDimensions();
  const listRef = useRef<FlatList<CrestVersionT>>(null);
  const modalSize = Math.max(180, Math.min(width - spacing.lg * 2, height - 300, 560));
  const selected = crests[selectedIndex] ?? crests[0];

  if (!selected) return null;

  const selectedYears = crestYearRange(selected, t('club.escudo.present'));

  return (
    <Modal
      visible={visible}
      transparent
      animationType={reduceMotion ? 'none' : 'fade'}
      onRequestClose={onClose}
      presentationStyle="overFullScreen"
    >
      <View style={styles.backdrop}>
        <View
          accessibilityViewIsModal
          testID="crest-fullscreen-viewer"
          style={styles.fullscreenViewer}
        >
          <View style={styles.modalHeader}>
            <Text accessibilityLiveRegion="polite" style={styles.position}>
              {t('club.escudo.position', {
                current: selectedIndex + 1,
                total: crests.length,
              })}
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('common.close')}
              onPress={onClose}
              style={styles.closeButton}
            >
              <Ionicons name="close" size={26} color={imageTokens.text} />
            </Pressable>
          </View>

          <FlatList
            ref={listRef}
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
              if (clamped !== selectedIndex) onSelect(clamped);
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
            <Text accessibilityRole="header" style={styles.footerTitle}>
              {selectedYears}
            </Text>
            {selected.description ? (
              <Text numberOfLines={3} style={styles.footerDescription}>
                {selected.description}
              </Text>
            ) : null}
            <Text style={styles.footerHint}>{t('club.escudo.swipeHint')}</Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('common.close')}
              onPress={onClose}
              style={styles.footerClose}
            >
              <Text style={styles.footerCloseText}>{t('common.close')}</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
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
  position: {
    color: imageTokens.text,
    ...text.body,
    fontVariant: ['tabular-nums'],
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
  footerTitle: {
    color: imageTokens.text,
    fontFamily: typography.headline,
    ...text.subtitle,
    fontWeight: '800',
  },
  footerDescription: {
    color: imageTokens.muted,
    ...text.body,
  },
  footerHint: {
    color: imageTokens.muted,
    ...text.caption,
  },
  footerClose: {
    minHeight: minTouch,
    borderRadius: radius.lg,
    backgroundColor: imageTokens.scrim,
    alignItems: 'center',
    justifyContent: 'center',
  },
  footerCloseText: {
    color: imageTokens.text,
    ...text.bodyLarge,
    fontWeight: '700',
  },
});
