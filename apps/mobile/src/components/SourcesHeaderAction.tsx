import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Pressable } from '@/components/Pressable';
import { useTranslation } from 'react-i18next';
import { minTouch } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

/**
 * Icono «i» discreto para pantallas con fotos de terceros. Abre Fuentes y
 * créditos filtrado por imágenes. Mismo tamaño táctil que el engranaje (44 pt)
 * y sin fondo ni halo, para no competir con el título.
 */
export function SourcesHeaderAction() {
  const { colors } = useTheme();
  const { t } = useTranslation();
  return (
    <Pressable
      testID="sources-header-button"
      accessibilityRole="button"
      accessibilityLabel={t('sources.title')}
      onPress={() => router.push('/sources?group=images')}
      style={{
        width: minTouch,
        height: minTouch,
        borderRadius: minTouch / 2,
        backgroundColor: 'transparent',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Ionicons name="information-circle-outline" size={22} color={colors.textMuted} />
    </Pressable>
  );
}
