import { isQualityTheme } from '@str-ops/shared';
import { notFound } from 'next/navigation';

import { listingIdSchema } from '@/features/apartments/address';
import { PlaceThemeView } from '@/features/quality/themes/place-theme-view';

interface PlaceThemePageProps {
  params: Promise<{ id: string; theme: string }>;
}

/**
 * A theme at a place (owner, 2026-11-29): its cases there and its sources. A listing's digits and a
 * theme code this build knows, or a 404.
 */
export default async function PlaceThemePage({ params }: PlaceThemePageProps) {
  const { id, theme } = await params;
  const parsed = listingIdSchema.safeParse(id);
  if (!parsed.success || !isQualityTheme(theme)) {
    notFound();
  }
  return <PlaceThemeView placeId={parsed.data} theme={theme} />;
}
