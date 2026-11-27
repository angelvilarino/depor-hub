import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/Button';
import { Pressable } from '@/components/Pressable';
import { Card } from '@/components/Screen';
import { HeroHeader, MapActions, MediaCredit, StatCounter } from '@/components/club/Editorial';
import { ImageCarousel, InfoCard, PhotoViewerModal } from '@/components/club/VenueWidgets';
import { EmptyState } from '@/components/StateViews';
import type { ClubT } from '@/data/schemas';
import { trainingFacts } from '@/features/club/logic';
import { minTouch, radius, spacing, text } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';
import { openExternal } from '@/utils/openExternal';
import { MutedText, SectionTitle } from './ui';

type IconName = React.ComponentProps<typeof Ionicons>['name'];

const STAT_ICONS: Record<string, IconName> = {
  area: 'resize-outline',
  riazor_pitches: 'football-outline',
  warmup_pitches: 'fitness-outline',
  main_building_area: 'business-outline',
  pitches: 'football-outline',
};

type FacilityCategory = NonNullable<ClubT['trainingCenter']>['facilityDetails'][number]['category'];

const FACILITY_ICONS: Record<FacilityCategory, IconName> = {
  pitch: 'football-outline',
  gym: 'barbell-outline',
  medical: 'medkit-outline',
  residence: 'bed-outline',
  office: 'business-outline',
  sustainability: 'leaf-outline',
  other: 'information-circle-outline',
};

const GALLERY_CATEGORIES = ['pitches', 'buildings', 'aerial', 'facilities', 'other'] as const;

export function TrainingSection({ club }: { club: ClubT }) {
  const { t, i18n } = useTranslation();
  const { colors } = useTheme();
  const [galleryCategory, setGalleryCategory] = useState<string>('all');
  const [planOpen, setPlanOpen] = useState(false);
  const [planFailed, setPlanFailed] = useState(false);
  const training = club.trainingCenter;

  if (!training) return <EmptyState message={t('club.training.empty')} />;

  const verifiedGallery = training.gallery.filter(
    (item) => item.kind === 'photo' && item.status === 'verified',
  );
  const heroPhoto = verifiedGallery[0] ?? null;
  const availableCategories = GALLERY_CATEGORIES.filter((cat) =>
    verifiedGallery.some((item) => item.category === cat),
  );
  const visibleGallery =
    galleryCategory === 'all'
      ? verifiedGallery
      : verifiedGallery.filter((item) => item.category === galleryCategory);

  const legacy = trainingFacts(training.facilities);
  const hasStats = training.stats.length > 0;
  const hasFacilityDetails = training.facilityDetails.length > 0;
  const verifiedPlan =
    training.plan && training.plan.kind === 'photo' && training.plan.status === 'verified'
      ? training.plan
      : null;

  const chips = [training.location].filter((value): value is string => Boolean(value));

  return (
    <View style={{ gap: spacing.md }}>
      <HeroHeader
        title={training.name ?? t('club.sections.training.title')}
        subtitle={training.location}
        icon="football-outline"
        image={heroPhoto?.url}
        credit={heroPhoto}
        chips={chips}
      />

      {hasStats ? (
        <View style={styles.section} testID="training-stats-section">
          <SectionTitle>{t('club.training.project')}</SectionTitle>
          <View style={styles.stats}>
            {training.stats.map((stat) => (
              <StatCounter
                key={stat.key}
                icon={STAT_ICONS[stat.key] ?? 'stats-chart-outline'}
                value={stat.value}
                suffix={stat.unit ? ` ${stat.unit}` : undefined}
                label={t(`club.training.statKeys.${stat.key}`, {
                  defaultValue: stat.label ?? stat.key,
                })}
                locale={i18n.language}
                status={stat.status}
                statusLabel={stat.label ?? stat.key}
              />
            ))}
          </View>
        </View>
      ) : legacy.facts.length > 0 ? (
        <View style={styles.section}>
          <SectionTitle>{t('club.training.project')}</SectionTitle>
          <View style={styles.stats}>
            {legacy.facts.map((fact, idx) => (
              <StatCounter
                key={`${fact.value}-${fact.label}`}
                icon={
                  idx === 0 ? 'resize-outline' : idx === 1 ? 'football-outline' : 'fitness-outline'
                }
                value={fact.value}
                suffix={fact.suffix ?? undefined}
                label={fact.label}
                locale={i18n.language}
              />
            ))}
          </View>
        </View>
      ) : null}

      {hasFacilityDetails ? (
        <View style={styles.section}>
          <SectionTitle>{t('club.training.facilities')}</SectionTitle>
          <View style={styles.grid}>
            {training.facilityDetails.map((facility) => (
              <InfoCard
                key={facility.id}
                testID={`facility-card-${facility.id}`}
                style={styles.gridItem}
                icon={FACILITY_ICONS[facility.category] ?? 'information-circle-outline'}
                title={facility.name}
                description={facility.description}
                media={
                  facility.media && facility.media.status === 'verified' ? facility.media : null
                }
                status={facility.status}
                statusLabel={facility.name}
                onPress={
                  facility.sourceUrl ? () => void openExternal(facility.sourceUrl!) : undefined
                }
              />
            ))}
          </View>
        </View>
      ) : legacy.notes.length > 0 ? (
        <View style={styles.section}>
          <SectionTitle>{t('club.training.facilities')}</SectionTitle>
          <View style={styles.grid}>
            {legacy.notes.map((note) => (
              <InfoCard
                key={note}
                style={styles.gridItem}
                icon={/populous|diseño/i.test(note) ? 'compass-outline' : 'leaf-outline'}
                title={note}
              />
            ))}
          </View>
        </View>
      ) : null}

      {verifiedGallery.length > 0 ? (
        <View style={styles.section} testID="training-gallery-section">
          <SectionTitle>{t('club.training.gallery')}</SectionTitle>
          {availableCategories.length > 1 ? (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.chips}
            >
              {['all', ...availableCategories].map((cat) => {
                const selected = galleryCategory === cat;
                const label =
                  cat === 'all'
                    ? t('club.training.allCategories')
                    : t(`club.training.categories.${cat}`, { defaultValue: cat });
                return (
                  <Pressable
                    key={cat}
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                    onPress={() => setGalleryCategory(cat)}
                    style={[
                      styles.filterChip,
                      {
                        backgroundColor: selected ? colors.primary : colors.surface,
                        borderColor: selected ? colors.primary : colors.border,
                      },
                    ]}
                  >
                    <Text
                      style={{
                        color: selected ? colors.onPrimary : colors.text,
                        ...text.body,
                        fontWeight: '700',
                      }}
                    >
                      {label}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          ) : null}
          <ImageCarousel photos={visibleGallery} testID="training-gallery-carousel" />
        </View>
      ) : null}

      {verifiedPlan ? (
        <View style={styles.section} testID="training-plan-section">
          <SectionTitle>{t('club.training.plan')}</SectionTitle>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('club.viewImage', { name: t('club.training.plan') })}
            onPress={() => setPlanOpen(true)}
            style={[
              styles.planCard,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            {!planFailed ? (
              <Image
                testID="training-plan-image"
                source={{ uri: verifiedPlan.url }}
                onError={() => setPlanFailed(true)}
                contentFit="contain"
                cachePolicy="memory-disk"
                recyclingKey={verifiedPlan.url}
                style={styles.planImage}
              />
            ) : (
              <View style={styles.planFallback}>
                <Ionicons name="map-outline" size={32} color={colors.textMuted} />
              </View>
            )}
            <View style={styles.planFooter}>
              <MutedText>{t('club.training.planTap')}</MutedText>
              <MediaCredit media={verifiedPlan} inline />
            </View>
          </Pressable>
          <PhotoViewerModal
            photos={[{ ...verifiedPlan, caption: t('club.training.plan') }]}
            initialIndex={planOpen ? 0 : null}
            onClose={() => setPlanOpen(false)}
          />
        </View>
      ) : null}

      {training.coordinates ? (
        <MapActions
          latitude={training.coordinates.lat}
          longitude={training.coordinates.lon}
          label={training.location ?? training.name ?? t('club.sections.training.title')}
        />
      ) : training.location ? (
        <InfoCard
          testID="training-location-card"
          icon="location-outline"
          title={t('club.training.location')}
          description={training.location}
        />
      ) : null}

      {training.description || training.highlights.length > 0 || training.sourceUrl ? (
        <Card>
          <SectionTitle>{t('club.training.moreInfo')}</SectionTitle>
          {training.description ? (
            <Text style={{ color: colors.text, ...text.bodyLarge }}>{training.description}</Text>
          ) : null}
          {training.highlights.map((item) => (
            <View key={item} style={styles.highlightRow}>
              <Ionicons name="checkmark-circle-outline" size={18} color={colors.primary} />
              <Text style={{ color: colors.text, ...text.body, flex: 1 }}>{item}</Text>
            </View>
          ))}
          {training.sourceUrl ? (
            <Button
              label={t('club.training.source')}
              variant="secondary"
              onPress={() => void openExternal(training.sourceUrl!)}
            />
          ) : null}
        </Card>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: spacing.sm },
  stats: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  gridItem: { flexBasis: '45%', flexGrow: 1, minWidth: 150 },
  chips: { gap: spacing.xs, flexDirection: 'row' },
  filterChip: {
    minHeight: minTouch,
    paddingHorizontal: spacing.md,
    borderRadius: radius.pill,
    borderWidth: StyleSheet.hairlineWidth,
    justifyContent: 'center',
  },
  planCard: {
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  planImage: { width: '100%', height: 200 },
  planFallback: { height: 200, alignItems: 'center', justifyContent: 'center' },
  planFooter: { padding: spacing.md, gap: spacing.xs },
  highlightRow: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm },
});
