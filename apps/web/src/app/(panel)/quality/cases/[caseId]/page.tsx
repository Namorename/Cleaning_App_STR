import { notFound } from 'next/navigation';
import { z } from 'zod';

import { CaseView } from '@/features/quality/cases/case-view';

interface CasePageProps {
  params: Promise<{ caseId: string }>;
}

const caseIdSchema = z.string().uuid();

/**
 * One case of «Качество объектов» (docs/property-cases.md). A uuid only: anything else is a 404, so a
 * path the proxy lets past its check opens nothing here.
 */
export default async function CasePage({ params }: CasePageProps) {
  const parsed = caseIdSchema.safeParse((await params).caseId);
  if (!parsed.success) {
    notFound();
  }
  return <CaseView caseId={parsed.data} />;
}
