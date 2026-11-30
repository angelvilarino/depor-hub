import { StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { PaperCard, SectionHeader, StatTile } from '@/components/design/DesignSystem';
import type { TitleDetailT } from '@/data/schemas';
import { spacing, text } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';
import { ProvenanceLine, SourceLink } from './parts';

/**
 * Resumen: la portada editorial de la edición. Las cifras (`records`) son las
 * que el YAML declara con su fuente; no se calculan aquí.
 */
export function SummarySection({ detail }: { detail: TitleDetailT }) {
  const { t } = useTranslation();
  const { colors } = useTheme();

  return (
    <View style={{ gap: spacing.md }}>
      {detail.records.length > 0 ? (
        <PaperCard>
          <SectionHeader
            icon="stats-chart-outline"
            title={t('titleDetail.records')}
            variant="paper"
          />
          <View style={styles.records}>
            {detail.records.map((record) => (
              <View key={record.label} style={styles.record}>
                <StatTile label={record.label} value={record.value} />
                {record.detail ? (
                  <Text style={{ color: colors.paper.muted, ...text.caption }}>
                    {record.detail}
                  </Text>
                ) : null}
                <SourceLink url={record.sourceUrl} />
              </View>
            ))}
          </View>
        </PaperCard>
      ) : null}

      {detail.curiosities.length > 0 ? (
        <PaperCard>
          <SectionHeader icon="sparkles-outline" title={t('titleDetail.curiosities')} />
          {detail.curiosities.map((curiosity) => (
            <View key={curiosity.title} style={{ gap: spacing.xs }}>
              <Text style={{ color: colors.paper.text, ...text.bodyLarge, fontWeight: '700' }}>
                {curiosity.title}
              </Text>
              <Text style={{ color: colors.paper.text, ...text.body }}>{curiosity.body}</Text>
              <SourceLink url={curiosity.sourceUrl} />
            </View>
          ))}
        </PaperCard>
      ) : null}

      {detail.quotes.length > 0 ? (
        <PaperCard>
          <SectionHeader icon="chatbox-ellipses-outline" title={t('titleDetail.quotes')} />
          {detail.quotes.map((quote, index) => {
            const author = quote.author
              ? t('titleDetail.quoteAuthor', {
                  author: quote.author,
                  role: quote.role ?? '',
                }).replace(/ · $/, '')
              : null;
            return (
              <View
                key={`${quote.text}-${index}`}
                style={[styles.quote, { borderLeftColor: colors.paper.border }]}
              >
                <Text style={{ color: colors.paper.text, ...text.bodyLarge, fontStyle: 'italic' }}>
                  «{quote.text}»
                </Text>
                {author ? (
                  <Text style={{ color: colors.paper.muted, ...text.body }}>{author}</Text>
                ) : null}
                <SourceLink url={quote.sourceUrl} />
              </View>
            );
          })}
        </PaperCard>
      ) : null}

      <PaperCard>
        <ProvenanceLine provenance={detail.provenance} />
      </PaperCard>
    </View>
  );
}

const styles = StyleSheet.create({
  records: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  record: { flexBasis: '45%', flexGrow: 1, gap: spacing.xs },
  quote: {
    gap: spacing.xs,
    borderLeftWidth: 3,
    paddingLeft: spacing.md,
  },
});
