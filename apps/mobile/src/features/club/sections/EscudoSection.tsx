import { useCallback, useState } from 'react';
import { ScrollView, StyleSheet, useWindowDimensions } from 'react-native';
import { useTranslation } from 'react-i18next';
import { EmptyState } from '@/components/StateViews';
import { DetailSheet } from '@/components/design/DetailSheet';
import type { ClubT } from '@/data/schemas';
import { crestYearRange } from '@/features/club/logic';
import { spacing } from '@/theme/tokens';
import { useReducedMotion } from '@/theme/useReducedMotion';
import { useTheme } from '@/theme/useTheme';
import { CrestCarousel } from '../crest/CrestCarousel';
import { CrestComparator } from '../crest/CrestComparator';
import { CrestDetail } from '../crest/CrestDetail';
import { CrestViewer } from '../crest/CrestViewer';

/**
 * Línea temporal del Escudo (14 versiones).
 *
 * - Carrusel de tarjetas por épocas: cada una muestra solo periodo e imagen;
 *   al pulsarla se abre su ficha (PNG de detalle y descripción).
 * - Comparador antes/después arrastrable con selector de fechas por lado.
 * - Miniaturas WebP en el carrusel y detalle/visor/comparador con el PNG de
 *   512 px (o SVG vigente).
 * - Sin crédito de imagen visible: vive en Fuentes y créditos (ADR 0047).
 */
export function EscudoSection({ club }: { club: ClubT }) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const { width } = useWindowDimensions();
  const reduceMotion = useReducedMotion();
  const crests = club.crests;
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [detailOpen, setDetailOpen] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [beforeIndex, setBeforeIndex] = useState(() => Math.max(0, (crests.length || 1) - 2));
  const [afterIndex, setAfterIndex] = useState(() => Math.max(0, crests.length - 1));

  const selectIndex = useCallback(
    (index: number) => {
      const clamped = Math.max(0, Math.min(crests.length - 1, index));
      setSelectedIndex(clamped);
    },
    [crests.length],
  );

  const openDetail = useCallback(
    (index: number) => {
      selectIndex(index);
      setDetailOpen(true);
    },
    [selectIndex],
  );

  const changeBefore = (index: number) => {
    setBeforeIndex(Math.max(0, Math.min(afterIndex - 1, index)));
  };
  const changeAfter = (index: number) => {
    setAfterIndex(Math.max(beforeIndex + 1, Math.min(crests.length - 1, index)));
  };

  if (crests.length === 0) {
    return <EmptyState message={t('club.escudo.empty')} />;
  }

  const selected = crests[selectedIndex] ?? crests[0]!;
  const selectedYears = crestYearRange(selected, t('club.escudo.present'));
  const cardWidth = Math.max(224, Math.min(320, Math.round(width * 0.74)));
  const interval = cardWidth + spacing.sm;
  // La tarjeta activa queda centrada en el ancho disponible.
  const side = Math.max(spacing.md, Math.round((width - cardWidth) / 2));

  return (
    <>
      <ScrollView
        style={{ flex: 1, backgroundColor: colors.background }}
        contentContainerStyle={styles.content}
        testID="escudo-scroll"
      >
        <CrestCarousel
          crests={crests}
          selectedIndex={selectedIndex}
          onSelect={selectIndex}
          onOpenDetail={openDetail}
          cardWidth={cardWidth}
          interval={interval}
          side={side}
          reduceMotion={reduceMotion}
          initialIndex={selectedIndex}
        />

        {crests.length >= 2 ? (
          <CrestComparator
            crests={crests}
            beforeIndex={beforeIndex}
            afterIndex={afterIndex}
            onChangeBefore={changeBefore}
            onChangeAfter={changeAfter}
          />
        ) : null}
      </ScrollView>

      <DetailSheet
        visible={detailOpen}
        onClose={() => setDetailOpen(false)}
        title={t('club.escudo.versionName', { years: selectedYears })}
        testID="crest-detail-sheet"
      >
        <CrestDetail
          crest={selected}
          onOpenFullscreen={() => {
            setDetailOpen(false);
            setModalOpen(true);
          }}
        />
      </DetailSheet>

      <CrestViewer
        visible={modalOpen}
        crests={crests}
        selectedIndex={selectedIndex}
        onSelect={selectIndex}
        onClose={() => setModalOpen(false)}
        reduceMotion={reduceMotion}
      />
    </>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: spacing.md,
    gap: spacing.lg,
  },
});
