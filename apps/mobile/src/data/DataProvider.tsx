import NetInfo from '@react-native-community/netinfo';
import { focusManager, onlineManager } from '@tanstack/react-query';
import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client';
import { type ReactNode, useEffect } from 'react';
import { AppState } from 'react-native';
import { persister } from './persister';
import { GC_TIME } from './queries';
import { queryClient } from './queryClient';

// Estado de red real (por defecto React Query asume "online" en móvil).
onlineManager.setEventListener((setOnline) =>
  NetInfo.addEventListener((state) => setOnline(!!state.isConnected)),
);

export function DataProvider({
  children,
  onHydrated,
}: {
  children: ReactNode;
  /** Se llama cuando la caché persistida terminó de restaurarse (o falló). */
  onHydrated?: () => void;
}) {
  // Al volver a primer plano, refrescar los datos que estén caducados.
  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => focusManager.setFocused(s === 'active'));
    return () => sub.remove();
  }, []);

  return (
    <PersistQueryClientProvider
      client={queryClient}
      // F3-03: el splash espera a que la caché esté disponible para no enseñar
      // esqueletos en el primer render sin red.
      onSuccess={onHydrated}
      onError={onHydrated}
      persistOptions={{
        persister,
        maxAge: GC_TIME,
        // v15: foto de cabecera, protagonistas y momentos de rivalidad; v14:
        // rivalidades ampliadas (ADR 0045); v12: fichas ricas de títulos (H8);
        // v11: himnos con vídeo y letra sincronizada (ADR 0037); v10: caché por
        // consulta (F3-04); v9: resumen + detalle de jugador.
        buster: 'data-v15',
        dehydrateOptions: { shouldDehydrateQuery: (q) => q.state.status === 'success' },
      }}
    >
      {children}
    </PersistQueryClientProvider>
  );
}
