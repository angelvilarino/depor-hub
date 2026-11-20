import { useEffect, useRef } from 'react';
import { ScrollView, StyleSheet, Text, type ScrollViewInstance } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Pressable } from '@/components/Pressable';
import type { TimedLyricT } from '@/data/schemas';
import { formatTimestamp } from '@/features/club/logic';
import { radius, spacing, text, typography } from '@/theme/tokens';
import { useReducedMotion } from '@/theme/useReducedMotion';
import { useTheme } from '@/theme/useTheme';

type Props = {
  lines: TimedLyricT[];
  activeIndex: number;
  /** Con el vídeo en pausa se conserva la línea activa, sin auto-scroll. */
  playing: boolean;
  onSeek: (timeMs: number) => void;
};

/**
 * Letra sincronizada: resalta la línea que suena y permite saltar a cualquier
 * marca. El auto-scroll solo se mueve mientras el vídeo está reproduciéndose y
 * respeta «Reducir movimiento».
 */
export function KaraokeLyrics({ lines, activeIndex, playing, onSeek }: Props) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const reduceMotion = useReducedMotion();
  const scrollRef = useRef<ScrollViewInstance>(null);
  const offsets = useRef<Record<number, number>>({});

  useEffect(() => {
    if (!playing || activeIndex < 0) return;
    const offset = offsets.current[activeIndex];
    if (offset == null) return;
    scrollRef.current?.scrollTo({
      y: Math.max(0, offset - spacing.lg),
      animated: !reduceMotion,
    });
  }, [activeIndex, playing, reduceMotion]);

  return (
    <ScrollView
      ref={scrollRef}
      nestedScrollEnabled
      style={styles.scroller}
      contentContainerStyle={styles.content}
      accessibilityLabel={t('club.himnos.lyricsTimed')}
    >
      {lines.map((line, index) => {
        const active = index === activeIndex;
        return (
          <Pressable
            key={`${line.timeMs}-${index}`}
            accessibilityRole="button"
            accessibilityLabel={t('club.himnos.karaokeSeek', {
              time: formatTimestamp(line.timeMs),
            })}
            accessibilityState={{ selected: active }}
            onLayout={(event) => {
              offsets.current[index] = event.nativeEvent.layout.y;
            }}
            onPress={() => onSeek(line.timeMs)}
            style={[
              styles.line,
              active && { borderLeftColor: colors.primary, backgroundColor: colors.background },
            ]}
          >
            <Text
              style={[
                active
                  ? { color: colors.text, ...text.subtitle, fontFamily: typography.headline }
                  : { color: colors.textMuted, ...text.bodyLarge },
              ]}
            >
              {line.text}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroller: { maxHeight: 340 },
  content: { paddingVertical: spacing.xs, gap: spacing.xs },
  line: {
    minHeight: 44,
    justifyContent: 'center',
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.sm,
    borderLeftWidth: 3,
    borderLeftColor: 'transparent',
    borderRadius: radius.sm,
  },
});
