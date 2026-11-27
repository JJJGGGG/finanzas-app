import { useLanguageSetting } from "@/hooks/use-language-setting";
import { getTodayDate } from "@/utils/dates/date-tools";
import { registerMovement } from "@/utils/db/movement-repository";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { z } from "zod";
import { useAgent } from "./common/use-agent";
import {
  buildMovementsAgentTools,
  buildMovementsSystemPrompt,
  createMovementsToolFunctions,
  DraftValues,
} from "./movements-agent-definition";

export type { DraftValues };

export type DraftField = 'name' | 'amount' | 'category' | 'date';

export type Draft = {
  // New for each staged draft, so the card resets even when the values repeat.
  id: number;
  status: 'review' | 'saving' | 'saved' | 'discarded';
  values: DraftValues;
};

export type DraftResult =
  | { ok: true }
  | { ok: false; fieldErrors?: Partial<Record<DraftField, string>>; message?: string };

export function useMovementsAgent() {
  const queryClient = useQueryClient();
  const { language } = useLanguageSetting();
  const [draft, setDraft] = useState<Draft | null>(null);

  const toolFunctions = createMovementsToolFunctions({
    stageDraft: (values) => setDraft((d) => ({ id: (d?.id ?? 0) + 1, status: 'review', values })),
    getToday: getTodayDate,
    language,
  });

  // The draft isn't sent to the model: the user fixes it in the ConfirmationCard, and the
  // agent input stays locked until it's saved or discarded (see project-decisions.md).
  const agent = useAgent({
    systemPrompt: buildMovementsSystemPrompt(language),
    tools: buildMovementsAgentTools(language),
    toolFunctions,
  });
  const draftOpen = draft?.status === 'review' || draft?.status === 'saving';

  async function confirmDraft(values: object): Promise<DraftResult> {
    setDraft((d) => d && { ...d, status: 'saving' });
    try {
      const [movement] = await registerMovement(values);
      setDraft((d) => d && { ...d, status: 'saved', values: movement });
      await queryClient.invalidateQueries({ queryKey: ['gastos'] });
      return { ok: true };
    } catch (err) {
      setDraft((d) => d && { ...d, status: 'review' });
      if (err instanceof z.ZodError) {
        const fieldErrors: Partial<Record<DraftField, string>> = {};
        for (const issue of err.issues) {
          const field = issue.path[0] as DraftField;
          fieldErrors[field] ??= issue.message;
        }
        return { ok: false, fieldErrors };
      }
      return { ok: false, message: err instanceof Error ? err.message : String(err) };
    }
  }

  function discardDraft() {
    setDraft((d) => d && { ...d, status: 'discarded' });
  }

  return { ...agent, draft, draftOpen, confirmDraft, discardDraft };
}