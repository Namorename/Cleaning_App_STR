import { describe, expect, test, vi } from 'vitest';

vi.mock('@/features/quality/cases/case-view', () => ({ CaseView: () => null }));

import QualityCasePage from '../(panel)/quality/cases/[caseId]/page';

/** What the page threw: Next's 404 is thrown, with a digest saying so. */
async function thrownBy(caseId: string): Promise<string> {
  try {
    await QualityCasePage({ params: Promise.resolve({ caseId }) });
  } catch (error) {
    return (error as { digest?: string }).digest ?? '';
  }
  return '';
}

/** A path the proxy lets past its check (.png and the like) must open no case. */
describe('/quality/cases/<id>', () => {
  test('hands a uuid to the case page', async () => {
    const page = await QualityCasePage({
      params: Promise.resolve({ caseId: 'c0000000-0000-4000-8000-000000000001' }),
    });

    expect(page.props.caseId).toBe('c0000000-0000-4000-8000-000000000001');
  });

  test.each(['x.png', 'c0000000-0000-4000-8000-000000000001.png', '201', 'abc', ''])(
    '%j is a 404',
    async (caseId) => {
      expect(await thrownBy(caseId)).toMatch(/404/);
    },
  );
});
