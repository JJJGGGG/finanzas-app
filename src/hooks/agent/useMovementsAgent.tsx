import { useLanguageSetting } from "@/hooks/use-language-setting";
import { getTodayDate } from "@/utils/dates/date-tools";
import { getLastMovement, registerMovement } from "@/utils/db/movement-repository";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { z } from "zod";
import { useAgent } from "./common/use-agent";
import {
  buildMovementsSystemPrompt,
  createMovementsToolFunctions,
  describeDraft,
  DraftValues,
  MOVEMENTS_AGENT_TOOLS,
} from "./movements-agent-definition";

export type { DraftValues };

export type DraftField = 'name' | 'amount' | 'category' | 'date';

export type Draft = {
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
    getLastMovement,
    stageDraft: (values) => setDraft({ status: 'review', values }),
    getToday: getTodayDate,
  });

  const agent = useAgent(
    { systemPrompt: buildMovementsSystemPrompt(getTodayDate(), language), tools: MOVEMENTS_AGENT_TOOLS, toolFunctions },
    {
      buildContext: () => describeDraft(draft?.status === 'review' ? draft.values : null),
    },
  );

  async function confirmDraft(values: object): Promise<DraftResult> {
    setDraft((d) => d && { ...d, status: 'saving' });
    try {
      const [movement] = await registerMovement(values);
      setDraft({ status: 'saved', values: movement });
      agent.clearCarryOver();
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
    agent.clearCarryOver();
  }

  return { ...agent, draft, confirmDraft, discardDraft };
}