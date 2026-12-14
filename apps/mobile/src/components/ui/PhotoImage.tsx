import { Image, type ImageContentFit, type ImageStyle } from 'expo-image';
import { useState } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import type { ReactNode } from 'react';
import { useReducedMotion } from '@/theme/useReducedMotion';
import { useTheme } from '@/theme/useTheme';
import { radius } from '@/theme/tokens';

/**
 * Imagen remota con fundido sutil y caída explícita.
 *
 * Las URLs externas no se copian al repositorio: solo se enlazan. Si la imagen
 * falla, el hueco lo ocupa el fallback (monograma, ilustración o vacío) y nunca
 * se muestra el icono roto del sistema.
 */
export function PhotoImage({
  uri,
  style,
  contentFit = 'cover',
  accessibilityLabel,
  fallback = null,
  recyclingKey,
  rounded = radius.md,
  testID,
}: {
  uri?: string | null;
  style?: StyleProp<ImageStyle>;
  contentFit?: ImageContentFit;
  accessibilityLabel?: string;
  fallback?: ReactNode;
  recyclingKey?: string;
  rounded?: number;
  testID?: string;
}) {
  const { colors } = useTheme();
  const reduced = useReducedMotion();
  const [failed, setFailed] = useState(false);
  const source = failed ? null : uri;

  return (
    <View
      style={[
        styles.frame,
        { backgroundColor: colors.surface, borderRadius: rounded },
        style as StyleProp<ViewStyle>,
      ]}
    >
      {source ? (
        <Image
          accessibilityLabel={accessibilityLabel}
          cachePolicy="memory-disk"
          contentFit={contentFit}
          onError={() => setFailed(true)}
          recyclingKey={recyclingKey ?? source}
          source={{ uri: source }}
          style={StyleSheet.absoluteFill}
          testID={testID}
          transition={reduced ? 0 : 180}
        />
      ) : (
        <View style={StyleSheet.absoluteFill}>{fallback}</View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  frame: { overflow: 'hidden' },
});
