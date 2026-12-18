import { Ionicons } from '@expo/vector-icons';
import { useCallback, useEffect, useRef } from 'react';
import {
  FlatList,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Animated, { FadeInUp } from 'react-native-reanimated';
import { useTranslation } from 'react-i18next';
import { Pressable } from '@/components/Pressable';
import { ClubImage } from '@/components/club/ClubImage';
import type { CrestVersionT } from '@/data/schemas';
import { crestYearRange } from '@/features/club/logic';
import { elevation, minTouch, motion, radius, spacing, text, typography } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

type Props = {
  crests: CrestVersionT[];
  selectedIndex: number;
  onSelect: (index: number) => void;
  onOpenDetail: (index: number) => void;
  cardWidth: number;
  interval: number;
  side: number;
  reduceMotion: boolean;
  /** Índice al montar; los cambios posteriores los mueve el propio carrusel. */
  initialIndex: number;
};

/**
 * Carrusel con snap: cada tarjeta muestra solo el escudo y su periodo sobre la
 * superficie neutra de la app, sin fondos por época. La información ampliada se
 * abre al pulsar la tarjeta, no debajo.
 */
export function CrestCarousel({
  crests,
  selectedIndex,
  onSelect,
  onOpenDetail,
  cardWidth,
  interval,
  side,
  reduceMotion,
  initialIndex,
}: Props) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const listRef = useRef<FlatList<CrestVersionT>>(null);
  const indexRef = useRef(initialIndex);

  useEffect(() => {
    if (indexRef.current > 0) {
      listRef.current?.scrollToOffset({
        offset: indexRef.current * interval,
        animated: false,
      });
    }
  }, [interval]);

  // Cambios externos (por ejemplo al deslizar el visor a pantalla completa)
  // mueven el carrusel; los gestos propios ya actualizan `indexRef` antes.
  useEffect(() => {
    if (selectedIndex === indexRef.current) return;
    indexRef.current = selectedIndex;
    listRef.current?.scrollToOffset({
      offset: selectedIndex * interval,
      animated: !reduceMotion,
    });
  }, [interval, reduceMotion, selectedIndex]);

  const handleScroll = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      const index = Math.round(event.nativeEvent.contentOffset.x / interval);
      const clamped = Math.max(0, Math.min(crests.length - 1, index));
      if (clamped !== indexRef.current) {
        indexRef.current = clamped;
        onSelect(clamped);
      }
    },
    [crests.length, interval, onSelect],
  );

  const move = (index: number) => {
    const clamped = Math.max(0, Math.min(crests.length - 1, index));
    if (clamped === indexRef.current) return;
    indexRef.current = clamped;
    listRef.current?.scrollToOffset({ offset: clamped * interval, animated: !reduceMotion });
    onSelect(clamped);
  };

  const visualHeight = Math.round(cardWidth * 0.72);
  const crestSize = Math.max(minTouch, Math.round(cardWidth * 0.56));

  return (
    <View style={styles.block} testID="crest-carousel-stage">
      <FlatList
        ref={listRef}
        testID="crest-carousel"
        data={crests}
        keyExtractor={(item) => item.id}
        horizontal
        nestedScrollEnabled
        showsHorizontalScrollIndicator={false}
        snapToInterval={interval}
        decelerationRate="fast"
        disableIntervalMomentum
        scrollEventThrottle={16}
        onScroll={handleScroll}
        // El `gap` de la lista separa también cabecera y primera tarjeta: se
        // descuenta aquí para que el primer snap quede a `side` del borde.
        ListHeaderComponent={<View style={{ width: Math.max(0, side - spacing.sm) }} />}
        ListFooterComponent={<View style={{ width: Math.max(0, side - spacing.sm) }} />}
        contentContainerStyle={styles.listContent}
        renderItem={({ item, index }) => {
          const years = crestYearRange(item, t('club.escudo.present'));
          const isSelected = index === selectedIndex;
          return (
            <Animated.View
              entering={
                reduceMotion
                  ? undefined
                  : FadeInUp.duration(motion.standard).delay(Math.min(index, 4) * motion.stagger)
              }
            >
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('club.escudo.openVersion', { years })}
                accessibilityHint={t('club.escudo.openDetail')}
                accessibilityState={{ selected: isSelected }}
                onPress={() => onOpenDetail(index)}
                testID={`crest-card-${item.id}`}
                style={styles.press}
              >
                <View
                  style={[
                    styles.card,
                    {
                      width: cardWidth,
                      backgroundColor: colors.surface,
                      borderColor: isSelected ? colors.primary : colors.border,
                      borderWidth: isSelected ? 2 : StyleSheet.hairlineWidth,
                      elevation: isSelected ? elevation.poster : elevation.paper,
                    },
                  ]}
                >
                  <View style={[styles.visual, { height: visualHeight }]}>
                    <ClubImage
                      path={item.image}
                      thumbnailPath={item.thumbnail}
                      label={t('club.escudo.versionName', { years })}
                      width={crestSize}
                      height={crestSize}
                      borderRadius={radius.lg}
                      testID={`crest-card-image-${item.id}`}
                    />
                  </View>
                  <View style={[styles.copy, { borderColor: colors.border }]}>
                    <Text numberOfLines={1} style={[styles.period, { color: colors.text }]}>
                      {years}
                    </Text>
                  </View>
                </View>
              </Pressable>
            </Animated.View>
          );
        }}
      />

      <View style={styles.navigation}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('club.escudo.previous')}
          accessibilityState={{ disabled: selectedIndex === 0 }}
          disabled={selectedIndex === 0}
          onPress={() => move(selectedIndex - 1)}
          style={[
            styles.navButton,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
              opacity: selectedIndex === 0 ? 0.4 : 1,
            },
          ]}
        >
          <Ionicons name="chevron-back" size={20} color={colors.text} />
        </Pressable>
        <Text accessibilityLiveRegion="polite" style={[styles.position, { color: colors.text }]}>
          {t('club.escudo.position', { current: selectedIndex + 1, total: crests.length })}
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('club.escudo.next')}
          accessibilityState={{ disabled: selectedIndex === crests.length - 1 }}
          disabled={selectedIndex === crests.length - 1}
          onPress={() => move(selectedIndex + 1)}
          style={[
            styles.navButton,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
              opacity: selectedIndex === crests.length - 1 ? 0.4 : 1,
            },
          ]}
        >
          <Ionicons name="chevron-forward" size={20} color={colors.text} />
        </Pressable>
      </View>

      <View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        pointerEvents="none"
        style={styles.progress}
        testID="crest-carousel-progress"
      >
        {crests.map((crest, index) => (
          <View
            key={crest.id}
            style={[
              styles.progressSegment,
              {
                backgroundColor: index === selectedIndex ? colors.primary : colors.border,
              },
            ]}
          />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  block: {
    marginHorizontal: -spacing.md,
    gap: spacing.md,
  },
  listContent: {
    gap: spacing.sm,
    alignItems: 'center',
    paddingVertical: spacing.xs,
  },
  press: { flexGrow: 0 },
  card: {
    borderRadius: radius.poster,
    overflow: 'hidden',
  },
  visual: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  copy: {
    alignItems: 'center',
    justifyContent: 'center',
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
  },
  period: {
    fontFamily: typography.headline,
    ...text.title,
    fontWeight: '800',
    textAlign: 'center',
    fontVariant: ['tabular-nums'],
  },
  navigation: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
    paddingHorizontal: spacing.md,
  },
  navButton: {
    width: minTouch,
    height: minTouch,
    borderRadius: radius.pill,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  position: {
    ...text.body,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  progress: {
    flexDirection: 'row',
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
  },
  progressSegment: {
    flex: 1,
    height: spacing.xs,
    borderRadius: radius.pill,
  },
});
