import { Text } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/Button';
import { DetailSheet } from '@/components/design/DetailSheet';
import { text } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

/**
 * Consentimiento explícito antes de cargar el reproductor de YouTube.
 *
 * Nada de YouTube se pide hasta aceptar: ni iframe, ni script, ni WebView. La
 * aceptación se guarda en Zustand y se puede revocar en Ajustes; al revocarla,
 * el siguiente toque vuelve a pedir permiso.
 */
export function ConsentSheet({
  visible,
  onClose,
  onAccept,
  onOpenExternal,
}: {
  visible: boolean;
  onClose: () => void;
  onAccept: () => void;
  onOpenExternal: () => void;
}) {
  const { t } = useTranslation();
  const { colors } = useTheme();

  return (
    <DetailSheet
      onClose={onClose}
      testID="title-video-consent"
      title={t('titleDetail.consentTitle')}
      visible={visible}
    >
      <Text style={{ color: colors.text, ...text.body }}>{t('titleDetail.consentBody')}</Text>
      <Text style={{ color: colors.textMuted, ...text.caption }}>
        {t('titleDetail.consentSettings')}
      </Text>
      <Button label={t('titleDetail.consentAccept')} onPress={onAccept} />
      <Button label={t('titleDetail.openVideo')} onPress={onOpenExternal} variant="secondary" />
    </DetailSheet>
  );
}
