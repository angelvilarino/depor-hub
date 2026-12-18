import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  runOnJS,
  runOnUI,
  useAnimatedStyle,
  useSharedValue,
} from 'react-native-reanimated';
import { useTranslation } from 'react-i18next';
import { Pressable } from '@/components/Pressable';
import { ClubImage } from '@/components/club/ClubImage';
import { DetailSheet } from '@/components/design/DetailSheet';
import type { CrestVersionT } from '@/data/schemas';
import { crestYearRange } from '@/features/club/logic';
import {
  imageTokens,
  minTouch,
  radius,
  rivalryTokens,
  spacing,
  text,
  typography,
} from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

type Props = {
  crests: CrestVersionT[];
  beforeIndex: number;
  afterIndex: number;
  onChangeBefore: (index: number) => void;
  onChangeAfter: (index: number) => void;
};

const HANDLE_SIZE = minTouch;
type PickerSide = 'before' | 'after';

/**
 * Comparador antes/después: dos versiones a tamaño de detalle (PNG 512) con una
 * línea arrastrable. Un selector por lado elige las dos fechas que se comparan;
 * la semántica `adjustable` mueve el divisor con acciones de accesibilidad.
 */
export function CrestComparator({
  crests,
  beforeIndex,
  afterIndex,
  onChangeBefore,
  onChangeAfter,
}: Props) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const { width: windowWidth } = useWindowDimensions();
  const [stageWidth, setStageWidth] = useState(() => Math.max(0, windowWidth - spacing.md * 3));
  const [ratio, setRatio] = useState(0.5);
  const [picker, setPicker] = useState<PickerSide | null>(null);
  const divider = useSharedValue(stageWidth * 0.5);
  const before = crests[beforeIndex] ?? crests[0];
  const after = crests[afterIndex] ?? crests.at(-1);
  const stageHeight = Math.max(220, Math.min(320, Math.round(stageWidth * 0.92)));

  const pan = Gesture.Pan()
    .minDistance(0)
    .onBegin((event) => {
      divider.value = Math.min(stageWidth, Math.max(0, event.x));
    })
    .onUpdate((event) => {
      divider.value = Math.min(stageWidth, Math.max(0, event.x));
    })
    .onEnd(() => {
      runOnJS(setRatio)(
        stageWidth > 0 ? Math.min(1, Math.max(0, divider.value / stageWidth)) : 0.5,
      );
    });

  const clipStyle = useAnimatedStyle(() => ({ width: divider.value }));
  const handleStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: divider.value - HANDLE_SIZE / 2 }],
  }));

  const adjust = (direction: -1 | 1) => {
    const next = Math.max(0, Math.min(1, ratio + direction * 0.1));
    setRatio(next);
    runOnUI((position: number, width: number) => {
      'worklet';
      divider.value = Math.min(width, Math.max(0, position));
    })(next * stageWidth, stageWidth);
  };

  if (!before || !after) return null;

  const beforeYears = crestYearRange(before, t('club.escudo.present'));
  const afterYears = crestYearRange(after, t('club.escudo.present'));

  const pickerOptions = (side: PickerSide) => {
    const activeIndex = side === 'before' ? beforeIndex : afterIndex;
    const from = side === 'before' ? 0 : beforeIndex + 1;
    const to = side === 'before' ? afterIndex - 1 : crests.length - 1;
    const choose = (index: number) => {
      if (side === 'before') onChangeBefore(index);
      else onChangeAfter(index);
      setPicker(null);
    };
    return crests
      .map((crest, index) => ({ crest, index }))
      .filter(({ index }) => index >= from && index <= to)
      .map(({ crest, index }) => {
        const years = crestYearRange(crest, t('club.escudo.present'));
        const selected = index === activeIndex;
        return (
          <Pressable
            key={crest.id}
            accessibilityRole="button"
            accessibilityLabel={t('club.escudo.versionName', { years })}
            accessibilityState={{ selected }}
            onPress={() => choose(index)}
            testID={`crest-comparator-${side}-option-${crest.id}`}
            style={[
              styles.option,
              {
                borderColor: selected ? colors.primary : colors.border,
                backgroundColor: selected ? colors.primary : colors.surface,
              },
            ]}
          >
            <Text style={[styles.optionText, { color: selected ? colors.onPrimary : colors.text }]}>
              {years}
            </Text>
            {selected ? <Ionicons name="checkmark" size={20} color={colors.onPrimary} /> : null}
          </Pressable>
        );
      });
  };

  return (
    <View style={styles.block} testID="crest-comparator">
      <View style={styles.header}>
        <Text accessibilityRole="header" style={[styles.title, { color: colors.text }]}>
          {t('club.escudo.comparatorTitle')}
        </Text>
        <Text style={[styles.hint, { color: colors.textMuted }]}>
          {t('club.escudo.comparatorHint')}
        </Text>
      </View>

      <View style={styles.pickers}>
        <View style={styles.picker}>
          <Text style={[styles.pickerLabel, { color: colors.textMuted }]}>
            {t('club.escudo.before')}
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${t('club.escudo.before')}: ${beforeYears}`}
            accessibilityHint={t('club.escudo.chooseBefore')}
            onPress={() => setPicker('before')}
            testID="crest-comparator-before-selector"
            style={[styles.select, { borderColor: colors.border, backgroundColor: colors.surface }]}
          >
            <Text numberOfLines={1} style={[styles.selectText, { color: colors.text }]}>
              {beforeYears}
            </Text>
            <Ionicons name="chevron-down" size={18} color={colors.textMuted} />
          </Pressable>
        </View>

        <View style={styles.picker}>
          <Text style={[styles.pickerLabel, { color: colors.textMuted }]}>
            {t('club.escudo.after')}
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${t('club.escudo.after')}: ${afterYears}`}
            accessibilityHint={t('club.escudo.chooseAfter')}
            onPress={() => setPicker('after')}
            testID="crest-comparator-after-selector"
            style={[styles.select, { borderColor: colors.border, backgroundColor: colors.surface }]}
          >
            <Text numberOfLines={1} style={[styles.selectText, { color: colors.text }]}>
              {afterYears}
            </Text>
            <Ionicons name="chevron-down" size={18} color={colors.textMuted} />
          </Pressable>
        </View>
      </View>

      <GestureDetector gesture={pan}>
        <View
          accessible
          accessibilityRole="adjustable"
          accessibilityLabel={t('club.escudo.comparatorA11y', {
            before: beforeYears,
            after: afterYears,
          })}
          accessibilityValue={{ min: 0, max: 100, now: Math.round(ratio * 100) }}
          accessibilityActions={[
            { name: 'increment', label: t('club.escudo.comparatorIncrement') },
            { name: 'decrement', label: t('club.escudo.comparatorDecrement') },
          ]}
          onAccessibilityAction={(event) => {
            adjust(event.nativeEvent.actionName === 'increment' ? 1 : -1);
          }}
          onLayout={(event) => {
            const width = Math.round(event.nativeEvent.layout.width);
            if (width <= 0) return;
            setStageWidth(width);
            runOnUI((position: number, maxWidth: number) => {
              'worklet';
              divider.value = Math.min(maxWidth, Math.max(0, position));
            })(width * ratio, width);
          }}
          style={[styles.stage, { height: stageHeight, backgroundColor: rivalryTokens.crestPlate }]}
        >
          {stageWidth > 0 ? (
            <>
              <View style={StyleSheet.absoluteFill}>
                <ClubImage
                  path={after.image}
                  label={t('club.escudo.versionName', { years: afterYears })}
                  width={stageWidth}
                  height={stageHeight}
                  borderRadius={radius.md}
                  testID="crest-comparator-after-image"
                />
              </View>
              <Animated.View style={[styles.clip, clipStyle, { height: stageHeight }]}>
                <View style={{ width: stageWidth, height: stageHeight }}>
                  <ClubImage
                    path={before.image}
                    label={t('club.escudo.versionName', { years: beforeYears })}
                    width={stageWidth}
                    height={stageHeight}
                    borderRadius={radius.md}
                    testID="crest-comparator-before-image"
                  />
                </View>
              </Animated.View>
              <View pointerEvents="none" style={[styles.tag, styles.tagLeft]}>
                <Text style={styles.tagText}>{beforeYears}</Text>
              </View>
              <View pointerEvents="none" style={[styles.tag, styles.tagRight]}>
                <Text style={styles.tagText}>{afterYears}</Text>
              </View>
              <Animated.View
                pointerEvents="none"
                style={[styles.handle, { height: stageHeight }, handleStyle]}
              >
                <View style={styles.handleLine} />
                <View style={styles.handleKnob}>
                  <Ionicons name="swap-horizontal" size={22} color={imageTokens.text} />
                </View>
              </Animated.View>
            </>
          ) : null}
        </View>
      </GestureDetector>

      <View style={styles.legend}>
        <Text style={[styles.legendText, { color: colors.textMuted }]}>
          {t('club.escudo.comparatorLegend')}
        </Text>
      </View>

      <DetailSheet
        visible={picker !== null}
        onClose={() => setPicker(null)}
        title={picker === 'after' ? t('club.escudo.chooseAfter') : t('club.escudo.chooseBefore')}
        testID={
          picker === 'after' ? 'crest-comparator-after-picker' : 'crest-comparator-before-picker'
        }
      >
        {picker ? pickerOptions(picker) : null}
      </DetailSheet>
    </View>
  );
}

const styles = StyleSheet.create({
  block: {
    gap: spacing.sm,
    borderRadius: radius.md,
    padding: spacing.sm,
  },
  header: { gap: spacing.xs },
  title: {
    fontFamily: typography.headline,
    ...text.subtitle,
    fontWeight: '800',
  },
  hint: { ...text.caption },
  pickers: { flexDirection: 'row', gap: spacing.sm },
  picker: { flex: 1, gap: spacing.xs },
  pickerLabel: {
    ...text.caption,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  select: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.xs,
    minHeight: minTouch,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: spacing.sm,
  },
  selectText: {
    flex: 1,
    ...text.body,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    minHeight: minTouch,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  optionText: {
    flex: 1,
    ...text.bodyLarge,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  stage: {
    borderRadius: radius.md,
    overflow: 'hidden',
  },
  clip: {
    position: 'absolute',
    top: 0,
    left: 0,
    overflow: 'hidden',
  },
  handle: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: HANDLE_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  handleLine: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: 2,
    backgroundColor: imageTokens.text,
  },
  handleKnob: {
    width: HANDLE_SIZE,
    height: HANDLE_SIZE,
    borderRadius: radius.pill,
    backgroundColor: imageTokens.scrim,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tag: {
    position: 'absolute',
    top: spacing.sm,
    maxWidth: '45%',
    borderRadius: radius.pill,
    backgroundColor: imageTokens.scrim,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
  },
  tagLeft: { left: spacing.sm },
  tagRight: { right: spacing.sm },
  tagText: {
    color: imageTokens.text,
    ...text.caption,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  legend: { paddingHorizontal: spacing.xs },
  legendText: { ...text.caption },
});
