import { type ReactNode } from 'react';
import {
  FlatList,
  StyleSheet,
  View,
  useWindowDimensions,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { spacing } from '@/theme/tokens';

/**
 * Carrusel horizontal con una tarjeta asomando en el borde.
 *
 * `snapToInterval` deja la tarjeta alineada; el padding lateral mantiene el
 * ritmo con el resto de la pantalla. No hay autoplay ni gestos ocultos.
 */
export function HorizontalCarousel<T>({
  data,
  renderItem,
  keyExtractor,
  itemWidth = 220,
  gap = spacing.sm,
  accessibilityLabel,
  contentStyle,
}: {
  data: readonly T[];
  renderItem: (item: T) => ReactNode;
  keyExtractor: (item: T, index: number) => string;
  itemWidth?: number;
  gap?: number;
  accessibilityLabel?: string;
  contentStyle?: StyleProp<ViewStyle>;
}) {
  const { width } = useWindowDimensions();
  const side = spacing.md;
  return (
    <View style={{ marginHorizontal: -side }}>
      <FlatList
        accessibilityLabel={accessibilityLabel}
        contentContainerStyle={[styles.content, { paddingHorizontal: side, gap }, contentStyle]}
        data={data as T[]}
        decelerationRate="fast"
        horizontal
        keyExtractor={keyExtractor}
        renderItem={({ item }) => (
          <View style={{ width: Math.min(itemWidth, width - side * 2) }}>{renderItem(item)}</View>
        )}
        showsHorizontalScrollIndicator={false}
        snapToAlignment="start"
        snapToInterval={Math.min(itemWidth, width - side * 2) + gap}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  content: { paddingVertical: spacing.xs },
});
