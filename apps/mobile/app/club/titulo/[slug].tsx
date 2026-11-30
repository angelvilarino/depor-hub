import { useLocalSearchParams } from 'expo-router';
import { TitleDetailScreen } from '@/features/club/title/TitleDetailScreen';

function single(value: string | string[] | undefined): string | null {
  const raw = Array.isArray(value) ? value[0] : value;
  return raw && raw.trim() ? raw : null;
}

export default function TitleScreen() {
  const params = useLocalSearchParams<{ slug?: string | string[] }>();
  return <TitleDetailScreen slug={single(params.slug)} />;
}
