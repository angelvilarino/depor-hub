import { Ionicons } from '@expo/vector-icons';
import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Pressable } from '@/components/Pressable';
import { DetailSheet } from '@/components/design/DetailSheet';
import { minTouch, radius, spacing, text } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';
import type { TitleFilters, TitleStatusFilter } from './filters';

type Props = {
  visible: boolean;
  onClose: () => void;
  competitions: string[];
  decades: number[];
  filters: TitleFilters;
  onChange: (filters: TitleFilters) => void;
  onClear: () => void;
};

const STATUSES: TitleStatusFilter[] = ['all', 'verified', 'pending'];

export function TitlesFilterSheet({
  visible,
  onClose,
  competitions,
  decades,
  filters,
  onChange,
  onClear,
}: Props) {
  const { t } = useTranslation();
  const { colors } = useTheme();

  const statusLabel = (status: TitleStatusFilter) =>
    status === 'all'
      ? t('club.titulos.allStatuses')
      : t(`club.status.${status === 'verified' ? 'verified' : 'pending_verification'}`);

  return (
    <DetailSheet
      visible={visible}
      onClose={onClose}
      title={t('club.titulos.filtersTitle')}
      testID="titles-filter-sheet"
    >
      <FilterSection title={t('club.titulos.competition')}>
        <OptionRow
          label={t('club.titulos.all')}
          selected={filters.competition === null}
          onPress={() => onChange({ ...filters, competition: null })}
        />
        {competitions.map((competition) => (
          <OptionRow
            key={competition}
            label={competition}
            selected={filters.competition === competition}
            onPress={() => onChange({ ...filters, competition })}
          />
        ))}
      </FilterSection>

      <FilterSection title={t('club.titulos.decade')}>
        <OptionRow
          label={t('club.titulos.allDecades')}
          selected={filters.decade === null}
          onPress={() => onChange({ ...filters, decade: null })}
        />
        {decades.map((decade) => (
          <OptionRow
            key={decade}
            label={t('club.titulos.decadeValue', { decade })}
            selected={filters.decade === decade}
            onPress={() => onChange({ ...filters, decade })}
          />
        ))}
      </FilterSection>

      <FilterSection title={t('club.titulos.status')}>
        {STATUSES.map((status) => (
          <OptionRow
            key={status}
            label={statusLabel(status)}
            selected={filters.status === status}
            onPress={() => onChange({ ...filters, status })}
          />
        ))}
      </FilterSection>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('club.titulos.clearFilters')}
        onPress={onClear}
        style={[styles.clear, { borderColor: colors.border }]}
      >
        <Text style={{ color: colors.primary, ...text.body, fontWeight: '700' }}>
          {t('club.titulos.clearFilters')}
        </Text>
      </Pressable>
    </DetailSheet>
  );
}

function FilterSection({ title, children }: { title: string; children: ReactNode }) {
  const { colors } = useTheme();
  return (
    <View style={styles.section}>
      <Text style={{ color: colors.textMuted, ...text.caption, fontWeight: '700' }}>{title}</Text>
      <View style={styles.options}>{children}</View>
    </View>
  );
}

function OptionRow({
  label,
  selected,
  onPress,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
}) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      accessibilityLabel={label}
      onPress={onPress}
      style={[
        styles.option,
        {
          backgroundColor: selected ? colors.surface : 'transparent',
          borderColor: selected ? colors.primary : colors.border,
        },
      ]}
    >
      <Text
        style={{
          color: selected ? colors.primary : colors.text,
          ...text.body,
          fontWeight: selected ? '700' : '500',
          flexShrink: 1,
          minWidth: 0,
        }}
      >
        {label}
      </Text>
      {selected ? <Ionicons name="checkmark" size={18} color={colors.primary} /> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  section: { gap: spacing.xs },
  options: { gap: spacing.xs },
  option: {
    minHeight: minTouch,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
  },
  clear: {
    minHeight: minTouch,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
  },
});
