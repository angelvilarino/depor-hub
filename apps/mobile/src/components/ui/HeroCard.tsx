import { LinearGradient } from 'expo-linear-gradient';
import { type ReactNode } from 'react';
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  FadeInDown,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { Pressable } from '@/components/Pressable';
import { PhotoImage } from './PhotoImage';
import { useReducedMotion } from '@/theme/useReducedMotion';
import { imageTokens, motion, radius, spacing, text, typography } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

/**
 * Tarjeta editorial grande: imagen a sangre, degradado y texto encima.
 *
 * El movimiento es intencionadamente corto: entrada en fundido y una pulsación
 * que encoge un 2 %. Con «reducir movimiento» activo no se anima nada.
 */
export function HeroCard({
  title,
  subtitle,
  image,
  imageFallback,
  overline,
  chips = [],
  badge,
  footer,
  onPress,
  accessibilityLabel,
  height = 232,
  style,
  testID,
}: {
  title: string;
  subtitle?: string | null;
  image?: string | null;
  imageFallback?: ReactNode;
  overline?: string | null;
  chips?: string[];
  badge?: ReactNode;
  footer?: ReactNode;
  onPress?: () => void;
  accessibilityLabel?: string;
  height?: number;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}) {
  const { colors } = useTheme();
  const reduced = useReducedMotion();
  const pressed = useSharedValue(1);
  const pressStyle = useAnimatedStyle(() => ({ transform: [{ scale: pressed.value }] }));

  const content = (
    <Animated.View
      entering={reduced ? undefined : FadeInDown.duration(motion.standard)}
      style={[styles.card, { height, backgroundColor: colors.surface }, style]}
      testID={testID}
    >
      <PhotoImage
        accessibilityLabel={accessibilityLabel ?? title}
        contentFit="cover"
        fallback={imageFallback}
        rounded={0}
        style={StyleSheet.absoluteFill}
        uri={image}
      />
      <LinearGradient
        colors={[imageTokens.heroFrom, 'rgba(4,19,36,0.35)', imageTokens.heroTo]}
        locations={[0, 0.42, 1]}
        pointerEvents="none"
        style={StyleSheet.absoluteFill}
      />
      <View style={styles.topRow}>
        {overline ? <Text style={styles.overline}>{overline}</Text> : <View />}
        {badge}
      </View>
      <View style={styles.copy}>
        {chips.length > 0 ? (
          <View style={styles.chips}>
            {chips.map((chip) => (
              <View key={chip} style={styles.chip}>
                <Text style={styles.chipText}>{chip}</Text>
              </View>
            ))}
          </View>
        ) : null}
        <Text
          accessibilityRole="header"
          numberOfLines={3}
          style={{ fontFamily: typography.headline, ...text.heading, color: imageTokens.text }}
        >
          {title}
        </Text>
        {subtitle ? (
          <Text numberOfLines={2} style={styles.subtitle}>
            {subtitle}
          </Text>
        ) : null}
        {footer}
      </View>
    </Animated.View>
  );

  if (!onPress) return content;

  return (
    <Animated.View style={pressStyle}>
      <Pressable
        accessibilityLabel={accessibilityLabel ?? title}
        accessibilityRole="button"
        onPress={onPress}
        onPressIn={() => {
          if (!reduced) pressed.set(withTiming(0.98, { duration: motion.fast }));
        }}
        onPressOut={() => {
          if (!reduced) pressed.set(withTiming(1, { duration: motion.fast }));
        }}
      >
        {content}
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radius.poster,
    overflow: 'hidden',
    justifyContent: 'space-between',
    padding: spacing.md,
  },
  topRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  overline: {
    color: imageTokens.muted,
    ...text.caption,
    fontWeight: '800',
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  copy: { gap: spacing.xs },
  subtitle: { color: imageTokens.muted, ...text.body },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  chip: {
    minHeight: 24,
    justifyContent: 'center',
    paddingHorizontal: spacing.sm,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(255,255,255,0.16)',
  },
  chipText: { color: imageTokens.text, ...text.caption, fontWeight: '700' },
});
