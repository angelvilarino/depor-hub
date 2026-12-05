import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams } from 'expo-router';
import { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Pressable } from '@/components/Pressable';
import { Screen } from '@/components/Screen';
import { PhotoImage } from '@/components/ui';
import { useClub, useNews, useRivalries, useSquad, useTitles } from '@/data/queries';
import { collectImageCredits } from '@/features/credits/logic';
import { minTouch, radius, spacing, text, typography } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';
import { openExternal } from '@/utils/openExternal';

type GroupId = 'matches' | 'squad' | 'news' | 'club' | 'history' | 'images' | 'weather' | 'crests';

type SourceGroup = {
  id: GroupId;
  source: string;
  url: string;
};

/**
 * Fuentes y créditos (ADR 0047).
 *
 * Agrupa por familia de dato, no por pantalla: así una misma fuente no aparece
 * repetida. Cada grupo declara qué aporta, su licencia o condición y un enlace.
 * La lista de imágenes se genera en tiempo de ejecución desde los JSON.
 */
const GROUPS: SourceGroup[] = [
  {
    id: 'matches',
    source: 'football-data.org',
    url: 'https://www.football-data.org/',
  },
  {
    id: 'squad',
    source: 'BDFutbol · Wikidata · Wikipedia · RC Deportivo',
    url: 'https://www.bdfutbol.com/es/',
  },
  {
    id: 'news',
    source: 'Medios y canales del Depor',
    url: 'https://github.com/angelvilarino/depor-hub',
  },
  {
    id: 'club',
    source: 'Web oficial del RC Deportivo',
    url: 'https://www.rcdeportivo.es/',
  },
  {
    id: 'history',
    source: 'BDFutbol · Wikipedia · Wikidata',
    url: 'https://es.wikipedia.org/wiki/Real_Club_Deportivo_de_La_Coru%C3%B1a',
  },
  {
    id: 'images',
    source: 'Wikimedia Commons · club · medios',
    url: 'https://commons.wikimedia.org/',
  },
  {
    id: 'weather',
    source: 'Open-Meteo',
    url: 'https://open-meteo.com/',
  },
  {
    id: 'crests',
    source: 'football-data.org · Wikimedia Commons',
    url: 'https://commons.wikimedia.org/',
  },
];

const isGroupId = (value: string | undefined): value is GroupId =>
  Boolean(value) && GROUPS.some((group) => group.id === value);

export default function SourcesScreen() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const { group } = useLocalSearchParams<{ group?: string }>();
  const active = isGroupId(group) ? group : null;

  const club = useClub();
  const news = useNews();
  const squad = useSquad();
  const titles = useTitles();
  const rivalries = useRivalries();

  const images = useMemo(
    () => collectImageCredits([club.data, news.data, squad.data, titles.data, rivalries.data]),
    [club.data, news.data, squad.data, titles.data, rivalries.data],
  );

  const groups = active ? GROUPS.filter((item) => item.id === active) : GROUPS;

  return (
    <Screen>
      <Text style={{ color: colors.textMuted, ...text.body }}>{t('sources.intro')}</Text>

      {groups.map((item) => (
        <View
          key={item.id}
          style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}
        >
          <View style={styles.cardTitle}>
            <Ionicons
              color={item.id === 'images' ? colors.primary : colors.textMuted}
              name={iconFor(item.id)}
              size={20}
            />
            <Text
              accessibilityRole="header"
              style={{ color: colors.text, ...text.subtitle, fontFamily: typography.headline }}
            >
              {t(`sources.groups.${item.id}`)}
            </Text>
          </View>
          <Text style={{ color: colors.text, ...text.body, fontWeight: '600' }}>{item.source}</Text>
          <Text style={{ color: colors.textMuted, ...text.body }}>
            {t(`sources.licenses.${item.id}`)}
          </Text>
          <Pressable
            accessibilityRole="link"
            accessibilityLabel={`${t('sources.open')}: ${item.source}`}
            onPress={() => void openExternal(item.url)}
            style={styles.link}
          >
            <Text style={{ color: colors.primary, ...text.body, fontWeight: '700' }}>
              {t('sources.open')}
            </Text>
            <Ionicons name="open-outline" color={colors.primary} size={16} />
          </Pressable>
        </View>
      ))}

      {(!active || active === 'images') && (
        <View style={styles.images}>
          <Text
            accessibilityRole="header"
            style={{ color: colors.text, ...text.title, fontFamily: typography.headline }}
          >
            {t('sources.imagesTitle')}
          </Text>
          <Text style={{ color: colors.textMuted, ...text.body }}>{t('sources.imagesHint')}</Text>
          {images.length === 0 ? (
            <Text style={{ color: colors.textMuted, ...text.body }}>{t('sources.noImages')}</Text>
          ) : (
            images.map((image) => (
              <View
                key={image.key}
                style={[
                  styles.imageRow,
                  { backgroundColor: colors.surface, borderColor: colors.border },
                ]}
              >
                <PhotoImage rounded={radius.sm} style={styles.thumb} uri={image.url} />
                <View style={styles.imageCopy}>
                  <Text
                    numberOfLines={2}
                    style={{ color: colors.text, ...text.body, fontWeight: '600' }}
                  >
                    {image.credit ?? image.author ?? t('sources.unknownAuthor')}
                  </Text>
                  {image.caption ? (
                    <Text numberOfLines={2} style={{ color: colors.textMuted, ...text.caption }}>
                      {image.caption}
                    </Text>
                  ) : null}
                  {image.license ? (
                    <Text style={{ color: colors.textMuted, ...text.caption }}>
                      {t('sources.license', { license: image.license })}
                    </Text>
                  ) : null}
                  {image.sourceUrl ? (
                    <Pressable
                      accessibilityRole="link"
                      onPress={() => void openExternal(image.sourceUrl!)}
                      style={styles.inlineLink}
                    >
                      <Text style={{ color: colors.primary, ...text.caption, fontWeight: '700' }}>
                        {t('sources.original')}
                      </Text>
                    </Pressable>
                  ) : null}
                </View>
              </View>
            ))
          )}
        </View>
      )}

      <Text style={{ color: colors.textMuted, ...text.caption }}>{t('sources.note')}</Text>
    </Screen>
  );
}

function iconFor(id: GroupId): React.ComponentProps<typeof Ionicons>['name'] {
  switch (id) {
    case 'matches':
      return 'football-outline';
    case 'squad':
      return 'people-outline';
    case 'news':
      return 'newspaper-outline';
    case 'club':
      return 'shield-outline';
    case 'history':
      return 'trophy-outline';
    case 'images':
      return 'images-outline';
    case 'weather':
      return 'partly-sunny-outline';
    default:
      return 'ribbon-outline';
  }
}

const styles = StyleSheet.create({
  card: {
    padding: spacing.md,
    gap: spacing.xs,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
  },
  cardTitle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.xs,
  },
  link: {
    minHeight: minTouch,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  images: { gap: spacing.sm },
  imageRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    padding: spacing.sm,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
  },
  thumb: { width: 56, height: 56 },
  imageCopy: { flex: 1, gap: spacing.xs },
  inlineLink: { minHeight: 32, justifyContent: 'center' },
});
