import { type ReactNode } from 'react';
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { FadeInUp } from 'react-native-reanimated';
import { Pressable } from '@/components/Pressable';
import { PhotoImage } from './PhotoImage';
import { useReducedMotion } from '@/theme/useReducedMotion';
import { motion, radius, spacing, text, typography } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

/** Tarjeta media compacta para carruseles: imagen, título y una línea de meta. */
export function MediaCard({
  title,
  meta,
  image,
  imageFallback,
  badge,
  onPress,
  width = 220,
  imageHeight = 124,
  accessibilityLabel,
  style,
  testID,
}: {
  title: string;
  meta?: string | null;
  image?: string | null;
  imageFallback?: ReactNode;
  badge?: ReactNode;
  onPress?: () => void;
  width?: number;
  imageHeight?: number;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}) {
  const { colors } = useTheme();
  const reduced = useReducedMotion();

  const body = (
    <Animated.View
      entering={reduced ? undefined : FadeInUp.duration(motion.standard)}
      style={[
        styles.card,
        { width, backgroundColor: colors.surface, borderColor: colors.border },
        style,
      ]}
      testID={testID}
    >
      <View>
        <PhotoImage
          accessibilityLabel={accessibilityLabel ?? title}
          fallback={imageFallback}
          rounded={0}
          style={{ width, height: imageHeight }}
          uri={image}
        />
        {badge ? <View style={styles.badge}>{badge}</View> : null}
      </View>
      <View style={styles.copy}>
        <Text
          numberOfLines={2}
          style={{
            color: colors.text,
            fontFamily: typography.headline,
            ...text.bodyLarge,
            fontWeight: '700',
          }}
        >
          {title}
        </Text>
        {meta ? (
          <Text numberOfLines={2} style={{ color: colors.textMuted, ...text.caption }}>
            {meta}
          </Text>
        ) : null}
      </View>
    </Animated.View>
  );

  if (!onPress) return body;
  return (
    <Pressable
      accessibilityLabel={accessibilityLabel ?? title}
      accessibilityRole="button"
      onPress={onPress}
    >
      {body}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
    gap: spacing.sm,
  },
  copy: { gap: spacing.xs, padding: spacing.sm, paddingTop: 0 },
  badge: { position: 'absolute', top: spacing.sm, left: spacing.sm },
});
