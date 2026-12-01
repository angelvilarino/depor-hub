import { Ionicons } from '@expo/vector-icons';
import { useEffect, useMemo, useState } from 'react';
import { Animated as RNAnimated, StyleSheet, Text, View } from 'react-native';
import Reanimated, { useAnimatedStyle, withTiming } from 'react-native-reanimated';
import { useTranslation } from 'react-i18next';
import { Pressable } from '@/components/Pressable';
import type { ClubT } from '@/data/schemas';
import { formatSeats, titleTotal, yearsOfHistory } from '@/features/club/logic';
import { motion, radius, spacing, text, typography } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';
import { useReducedMotion } from '@/theme/useReducedMotion';
import { nowMs } from '@/utils/clock';

type IconName = React.ComponentProps<typeof Ionicons>['name'];

type StatItem = {
  key: string;
  icon: IconName;
  label: string;
  /** Valor final, usado por el lector de pantalla y por la animación. */
  value: number;
  /** Texto ya formateado; las cifras anuales no llevan separador de miles. */
  display: string;
  /** Solo las cifras contables se animan; los años nunca. */
  animate: boolean;
};

/**
 * H7.11: cifras de la portada en rejilla 2×2. Cada tarjeta es una unidad
 * accesible de 44 pt como mínimo; los años se muestran sin separador y sin
 * animación de conteo, y el resto respeta Reducir movimiento.
 */
export function ClubStats({
  club,
  titlesCount,
}: {
  club: ClubT;
  /** Ediciones de `titles.json`; si no hay, se usa la suma de `club.titles`. */
  titlesCount?: number | null;
}) {
  const { t, i18n } = useTranslation();
  const identity = club.identity;
  const history = identity.foundedYear ? yearsOfHistory(identity.foundedYear, nowMs()) : null;
  const totalTitles = titlesCount ?? titleTotal(club.titles);
  const capacity = club.stadium?.capacity?.total ?? null;
  const items = (
    [
      identity.foundedYear
        ? {
            key: 'founded',
            icon: 'flag-outline' as const,
            label: t('club.stats.founded'),
            value: identity.foundedYear,
            display: String(identity.foundedYear),
            animate: false,
          }
        : null,
      history !== null
        ? {
            key: 'history',
            icon: 'hourglass-outline' as const,
            label: t('club.stats.history'),
            value: history,
            display: String(history),
            animate: false,
          }
        : null,
      totalTitles
        ? {
            key: 'titles',
            icon: 'trophy-outline' as const,
            label: t('club.stats.titles'),
            value: totalTitles,
            display: formatSeats(totalTitles, i18n.language),
            animate: true,
          }
        : null,
      capacity
        ? {
            key: 'capacity',
            icon: 'people-outline' as const,
            label: t('club.stats.capacity'),
            value: capacity,
            display: formatSeats(capacity, i18n.language),
            animate: true,
          }
        : null,
    ] as (StatItem | null)[]
  ).filter((item): item is StatItem => item !== null);

  if (!items.length) return null;

  return (
    <View testID="club-stats" style={styles.grid}>
      {items.map((item) => (
        <StatCard key={item.key} item={item} locale={i18n.language} />
      ))}
    </View>
  );
}

function StatCard({ item, locale }: { item: StatItem; locale: string }) {
  const { colors } = useTheme();
  const reduceMotion = useReducedMotion();
  const [pressed, setPressed] = useState(false);
  const animatedStyle = useAnimatedStyle(
    () => ({
      transform: [
        {
          scale: reduceMotion ? 1 : withTiming(pressed ? 0.97 : 1, { duration: motion.fast }),
        },
      ],
    }),
    [pressed, reduceMotion],
  );
  const progress = useMemo(() => new RNAnimated.Value(0), []);
  const [shown, setShown] = useState(0);
  const formatter = useMemo(() => new Intl.NumberFormat(locale), [locale]);

  useEffect(() => {
    if (!item.animate || reduceMotion) return;
    progress.setValue(0);
    const listener = progress.addListener(({ value }) => setShown(Math.round(value)));
    RNAnimated.timing(progress, {
      toValue: item.value,
      duration: motion.slow,
      useNativeDriver: false,
    }).start();
    return () => {
      progress.removeListener(listener);
      progress.stopAnimation();
    };
  }, [item.animate, item.value, progress, reduceMotion]);

  const display = item.animate ? formatter.format(reduceMotion ? item.value : shown) : item.display;

  return (
    <Reanimated.View style={[styles.cardWrap, animatedStyle]}>
      <Pressable
        accessible
        accessibilityRole="summary"
        accessibilityLabel={`${item.label}: ${item.display}`}
        onPressIn={() => setPressed(true)}
        onPressOut={() => setPressed(false)}
        style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}
      >
        <Ionicons
          name={item.icon}
          size={22}
          color={colors.primary}
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
        />
        <Text style={[styles.value, { color: colors.text }]}>{display}</Text>
        <Text style={[styles.label, { color: colors.textMuted }]}>{item.label}</Text>
      </Pressable>
    </Reanimated.View>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  cardWrap: { flexBasis: '47%', flexGrow: 1 },
  card: {
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    gap: spacing.xs,
    minHeight: 96,
    padding: spacing.md,
  },
  value: {
    fontFamily: typography.numeric,
    ...text.display,
    fontWeight: '900',
  },
  label: { ...text.body, fontWeight: '600' },
});
