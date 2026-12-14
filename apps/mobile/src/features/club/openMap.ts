import { Linking, Platform } from 'react-native';
import { directionsUrl, mapUrl, webMapUrl } from './logic';

/**
 * Abre una ubicación en el mapa nativo (Apple Maps en iOS, `geo:` en Android) y
 * cae a Google Maps por HTTPS si el esquema no está disponible. Devuelve `false`
 * solo cuando no se ha podido abrir ninguna de las dos vías.
 */
export async function openMapLocation(
  latitude: number,
  longitude: number,
  label: string,
): Promise<boolean> {
  try {
    await Linking.openURL(mapUrl(latitude, longitude, label, Platform.OS));
    return true;
  } catch {
    // El esquema nativo puede no existir en simuladores o en web.
  }
  try {
    await Linking.openURL(webMapUrl(latitude, longitude));
    return true;
  } catch {
    return false;
  }
}

/**
 * Abre la ruta hasta la ubicación en la app de mapas nativa y cae a la ruta de
 * Google Maps por HTTPS si el esquema no existe.
 */
export async function openDirections(latitude: number, longitude: number): Promise<boolean> {
  try {
    await Linking.openURL(directionsUrl(latitude, longitude, Platform.OS));
    return true;
  } catch {
    // Sin app de mapas: se intenta la ruta web.
  }
  try {
    await Linking.openURL(
      `https://www.google.com/maps/dir/?api=1&destination=${latitude},${longitude}`,
    );
    return true;
  } catch {
    return false;
  }
}
