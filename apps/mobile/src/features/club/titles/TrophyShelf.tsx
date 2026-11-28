import { StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { radius, spacing, text } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';
import type { ShelfGroup } from './filters';

/**
 * Estantería del palmarés: una balda por competición y una placa por año.
 * Sustituye al muro de chips de filtro; el filtrado vive en un único control.
 */
export function TrophyShelf({ groups }: { groups: ShelfGroup[] }) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  if (groups.length === 0) return null;

  return (
    <View style={styles.shelf} testID="trophy-shelf">
      {groups.map((group) => (
        <View key={group.competition} style={styles.group} testID="trophy-shelf-group">
          <Text
            accessibilityRole="header"
            style={{
              color: colors.text,
              ...text.bodyLarge,
              fontWeight: '800',
              alignSelf: 'stretch',
              minWidth: 0,
              flexShrink: 1,
            }}
          >
            {group.competition}
          </Text>
          <Text style={{ color: colors.textMuted, ...text.caption }}>
            {t('club.titulos.count', { count: group.years.length })}
          </Text>
          <View style={[styles.years, { borderBottomColor: colors.border }]}>
            {group.years.map((year) => (
              <View
                key={year}
                style={[
                  styles.plaque,
                  { backgroundColor: colors.surface, borderColor: colors.border },
                ]}
              >
                <Text style={{ color: colors.primary, ...text.body, fontWeight: '800' }}>
                  {year}
                </Text>
              </View>
            ))}
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  shelf: { gap: spacing.md },
  group: { gap: spacing.xs },
  years: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
    paddingBottom: spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  plaque: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: radius.sm,
    borderWidth: StyleSheet.hairlineWidth,
  },
});
