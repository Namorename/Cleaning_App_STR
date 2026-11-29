'use client';

import { PROBLEM_LEVELS, storedUrgency, type ProblemLevel } from '@str-ops/shared';
import { useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { NativeSelect } from '@/components/ui/native-select';
import { Textarea } from '@/components/ui/textarea';
import { dueDayRange } from '@/features/problems/due';
import { MAX_PROBLEM_DESCRIPTION, MAX_PROBLEM_TITLE } from '@/features/problems/schema';
import { serverErrorText } from '@/lib/server-error';

import { useCreateCaseTask } from './use-cases';

interface CaseTaskDialogProps {
  caseId: string;
  /** What the form starts with: the case's theme or category, as the office reads it. */
  initialTitle: string;
  /** The case's urgency: the form starts there. */
  initialLevel: ProblemLevel;
  /**
   * The case is of a category: the category names the task and sets its urgency (report_problem),
   * so the two are shown and not asked.
   */
  byCategory: boolean;
  onClose: () => void;
}

/**
 * «Создать задание» from a case (owner, 2026-11-29): the place, theme and category are the case's and
 * not asked; the office writes what to do, its urgency and, if it wants, the day. Mounted only while
 * open, so every opening mints its own id: a press repeated after a lost answer makes the same task.
 * While the write is on its way the form cannot be closed, so its answer always lands here.
 */
export function CaseTaskDialog({
  caseId,
  initialTitle,
  initialLevel,
  byCategory,
  onClose,
}: CaseTaskDialogProps) {
  const { t } = useTranslation();
  const create = useCreateCaseTask(caseId);
  const [problemId] = useState(() => crypto.randomUUID());
  const [title, setTitle] = useState(initialTitle);
  const [description, setDescription] = useState('');
  const [level, setLevel] = useState<ProblemLevel>(initialLevel);
  const [dueOn, setDueOn] = useState('');
  const [dueRange] = useState(() => dueDayRange());
  const failure = create.isError ? serverErrorText(create.error) : null;

  const close = () => {
    if (!create.isPending) {
      onClose();
    }
  };

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (title.trim() === '' || create.isPending) {
      return;
    }
    const urgency = storedUrgency(level);
    create.mutate(
      {
        problemId,
        title: title.trim(),
        description: description.trim(),
        priority: urgency.priority,
        critical: urgency.critical,
        dueOn,
      },
      { onSuccess: onClose },
    );
  };

  return (
    <Dialog open onOpenChange={(next) => (next ? undefined : close())}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{t('panel.quality.cases.task.title')}</DialogTitle>
          <DialogDescription>{t('panel.quality.cases.task.description')}</DialogDescription>
        </DialogHeader>
        <form className="flex flex-col gap-4" onSubmit={submit}>
          <div className="flex flex-col gap-1">
            <Label htmlFor="case-task-title">{t('panel.quality.cases.task.what')}</Label>
            <Input
              id="case-task-title"
              value={title}
              maxLength={MAX_PROBLEM_TITLE}
              onChange={(event) => setTitle(event.target.value)}
              disabled={create.isPending || byCategory}
              aria-describedby={byCategory ? 'case-task-by-category' : undefined}
            />
          </div>
          <div className="flex flex-col gap-1">
            <Label htmlFor="case-task-details">{t('panel.quality.cases.task.details')}</Label>
            <Textarea
              id="case-task-details"
              value={description}
              maxLength={MAX_PROBLEM_DESCRIPTION}
              onChange={(event) => setDescription(event.target.value)}
              disabled={create.isPending}
            />
          </div>
          <div className="flex flex-wrap gap-4">
            <div className="flex flex-col gap-1">
              <Label htmlFor="case-task-level">{t('panel.quality.cases.task.priority')}</Label>
              <NativeSelect
                id="case-task-level"
                value={level}
                onChange={(event) => setLevel(event.target.value as ProblemLevel)}
                disabled={create.isPending || byCategory}
                aria-describedby={byCategory ? 'case-task-by-category' : undefined}
              >
                {PROBLEM_LEVELS.map((option) => (
                  <option key={option} value={option}>
                    {t(`problems.priorities.${option}`)}
                  </option>
                ))}
              </NativeSelect>
            </div>
            <div className="flex flex-col gap-1">
              <Label htmlFor="case-task-due">{t('panel.quality.cases.task.due')}</Label>
              <Input
                id="case-task-due"
                type="date"
                value={dueOn}
                min={dueRange.min}
                max={dueRange.max}
                onChange={(event) => setDueOn(event.target.value)}
                disabled={create.isPending}
              />
            </div>
          </div>
          {byCategory ? (
            <p id="case-task-by-category" className="text-sm text-muted-foreground">
              {t('panel.quality.cases.task.byCategory')}
            </p>
          ) : null}
          {failure === null ? null : (
            <p role="alert" className="text-sm text-destructive">
              {t('panel.quality.cases.task.failed')}: {failure.text}
              {failure.detail === null ? null : (
                <span className="block text-xs">{failure.detail}</span>
              )}
            </p>
          )}
          <div className="flex flex-wrap justify-end gap-2">
            <Button type="button" variant="ghost" onClick={close} disabled={create.isPending}>
              {t('panel.quality.cases.task.cancel')}
            </Button>
            <Button type="submit" disabled={create.isPending || title.trim() === ''}>
              {t('panel.quality.cases.task.save')}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
