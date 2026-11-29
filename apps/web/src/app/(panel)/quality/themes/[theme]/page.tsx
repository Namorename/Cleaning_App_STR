import { isQualityTheme } from '@str-ops/shared';
import { notFound } from 'next/navigation';

import { PortfolioThemeView } from '@/features/quality/themes/portfolio-theme-view';

interface PortfolioThemePageProps {
  params: Promise<{ theme: string }>;
}

/**
 * A theme across the portfolio (owner, 2026-11-29): its places with their priority, and its sources.
 * A theme code this build knows, or a 404.
 */
export default async function PortfolioThemePage({ params }: PortfolioThemePageProps) {
  const { theme } = await params;
  if (!isQualityTheme(theme)) {
    notFound();
  }
  return <PortfolioThemeView theme={theme} />;
}
