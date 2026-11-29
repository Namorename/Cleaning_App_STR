import { describe, expect, test, vi } from 'vitest';

vi.mock('@/features/quality/themes/portfolio-theme-view', () => ({
  PortfolioThemeView: () => null,
}));
vi.mock('@/features/quality/themes/place-theme-view', () => ({ PlaceThemeView: () => null }));

import PlaceThemePage from '../(panel)/quality/[id]/themes/[theme]/page';
import PortfolioThemePage from '../(panel)/quality/themes/[theme]/page';

/** What a page threw: Next's 404 is thrown, with a digest saying so. */
async function thrownBy(run: () => Promise<unknown>): Promise<string> {
  try {
    await run();
  } catch (error) {
    return (error as { digest?: string }).digest ?? '';
  }
  return '';
}

describe('/quality/themes/<theme>', () => {
  test('hands a known theme to its page', async () => {
    const page = await PortfolioThemePage({ params: Promise.resolve({ theme: 'furniture' }) });
    expect(page.props.theme).toBe('furniture');
  });

  test.each(['nonsense', 'tv.png', '', 'FURNITURE'])('%j is a 404', async (theme) => {
    expect(
      await thrownBy(() => PortfolioThemePage({ params: Promise.resolve({ theme }) })),
    ).toMatch(/404/);
  });
});

describe('/quality/<id>/themes/<theme>', () => {
  test('hands a listing and a known theme to its page', async () => {
    const page = await PlaceThemePage({ params: Promise.resolve({ id: '412432', theme: 'tv' }) });
    expect(page.props).toEqual({ placeId: 412432, theme: 'tv' });
  });

  test.each([
    ['x.png', 'tv'],
    ['412432', 'nonsense'],
    ['412432', 'tv.png'],
  ])('%j with %j is a 404', async (id, theme) => {
    expect(
      await thrownBy(() => PlaceThemePage({ params: Promise.resolve({ id, theme }) })),
    ).toMatch(/404/);
  });
});
