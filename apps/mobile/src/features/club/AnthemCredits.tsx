import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import type { AnthemCreditT } from '@/data/schemas';
import {
  avatarColor,
  creditRoleIcon,
  creditRoleLabel,
  initials,
  parseCreditLine,
} from '@/features/club/logic';
import { imageTokens, radius, spacing, text } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

/**
 * Créditos del himno sin cambiar el contrato: el rol se presenta como chip con
 * icono, los nombres como personas con avatar de iniciales y los instrumentos
 * como mini-chips. Si una línea no sigue `Persona: instrumento, instrumento`
 * se muestra tal cual, sin inventar roles ni instrumentos.
 */
export function AnthemCredits({ credits }: { credits: AnthemCreditT[] }) {
  const { t } = useTranslation();
  const { colors } = useTheme();

  return (
    <View style={styles.list}>
      {credits.map((credit, index) => (
        <View key={`${credit.role}-${index}`} style={styles.block}>
          <View style={styles.roleChip}>
            <Ionicons name={creditRoleIcon(credit.role)} size={16} color={colors.primary} />
            <Text style={[styles.roleLabel, { color: colors.primary }]}>
              {creditRoleLabel(credit.role, t)}
            </Text>
          </View>

          {credit.names.map((name) => {
            const parsed = parseCreditLine(name);
            if (!parsed.person) {
              return (
                <Text key={name} style={[styles.plainLine, { color: colors.text }]}>
                  {parsed.original}
                </Text>
              );
            }
            return (
              <View key={name} style={styles.person}>
                <View
                  accessibilityElementsHidden
                  importantForAccessibility="no"
                  style={[styles.avatar, { backgroundColor: avatarColor(parsed.person) }]}
                >
                  <Text style={styles.avatarLabel}>{initials(parsed.person)}</Text>
                </View>
                <View style={styles.personText}>
                  <Text style={{ color: colors.text, ...text.bodyLarge, fontWeight: '700' }}>
                    {parsed.person}
                  </Text>
                  {parsed.instruments.length > 0 ? (
                    <View style={styles.instruments}>
                      {parsed.instruments.map((instrument) => (
                        <View
                          key={instrument}
                          style={[
                            styles.instrument,
                            { borderColor: colors.border, backgroundColor: colors.background },
                          ]}
                        >
                          <Text style={{ color: colors.textMuted, ...text.caption }}>
                            {instrument}
                          </Text>
                        </View>
                      ))}
                    </View>
                  ) : null}
                </View>
              </View>
            );
          })}

          {credit.text ? (
            <Text style={{ color: colors.text, ...text.bodyLarge }}>{credit.text}</Text>
          ) : null}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: spacing.md },
  block: { gap: spacing.sm },
  roleChip: {
    alignSelf: 'flex-start',
    minHeight: 32,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.sm,
    borderRadius: radius.pill,
  },
  roleLabel: { ...text.caption, fontWeight: '800', letterSpacing: 1, textTransform: 'uppercase' },
  person: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm },
  avatar: {
    width: 34,
    height: 34,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarLabel: { color: imageTokens.text, ...text.caption, fontWeight: '800' },
  personText: { flex: 1, gap: spacing.xs },
  instruments: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  instrument: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 0,
    borderRadius: radius.pill,
    borderWidth: StyleSheet.hairlineWidth,
  },
  plainLine: { ...text.bodyLarge },
});
