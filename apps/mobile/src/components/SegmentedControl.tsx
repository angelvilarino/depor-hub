import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Pressable } from '@/components/Pressable';
import { minTouch, radius, spacing } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

type Props<T extends string> = {
  value: T;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
  /** Con muchas opciones, el control se desplaza en horizontal en vez de comprimirse. */
  scroll?: boolean;
};

export function SegmentedControl<T extends string>({
  value,
  options,
  onChange,
  scroll = false,
}: Props<T>) {
  const { colors } = useTheme();

  const items = options.map((o) => {
    const selected = o.value === value;
    return (
      <Pressable
        key={o.value}
        accessibilityRole="button"
        accessibilityState={{ selected }}
        onPress={() => onChange(o.value)}
        style={[
          styles.item,
          scroll && styles.scrollItem,
          { backgroundColor: selected ? colors.primary : 'transparent' },
        ]}
      >
        <Text
          numberOfLines={1}
          style={{ color: selected ? colors.onPrimary : colors.text, fontWeight: '600' }}
        >
          {o.label}
        </Text>
      </Pressable>
    );
  });

  if (scroll) {
    return (
      <ScrollView
        horizontal
        contentContainerStyle={styles.scrollContent}
        showsHorizontalScrollIndicator={false}
        style={[styles.row, { backgroundColor: colors.surface, borderColor: colors.border }]}
        testID="segmented-scroll"
      >
        {items}
      </ScrollView>
    );
  }

  return (
    <View style={[styles.row, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      {items}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    padding: spacing.xs,
  },
  scrollContent: { flexDirection: 'row', gap: spacing.xs },
  item: {
    flex: 1,
    minHeight: minTouch,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.md,
  },
  scrollItem: {
    flex: 0,
    paddingHorizontal: spacing.md,
  },
});
