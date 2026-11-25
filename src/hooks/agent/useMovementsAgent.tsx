import { ALLOWED_CATEGORIES, MovementInsertSchema } from "@/db/schema";
import { getTodayDate } from "@/utils/dates/date-tools";
import { parseAmount } from "@/utils/money/format-money";
import { getLastMovement, registerMovement } from "@/utils/db/movement-repository";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { z } from "zod";
import { useAgent } from "./common/use-agent";

export type DraftField = 'name' | 'amount' | 'category' | 'date';

export type DraftValues = { name: string; amount: number; category: string; date: string };

export type Draft = {
  status: 'review' | 'saving' | 'saved' | 'discarded';
  values: DraftValues;
};

export type DraftResult =
  | { ok: true }
  | { ok: false; fieldErrors?: Partial<Record<DraftField, string>>; message?: string };

export function useMovementsAgent() {
  const queryClient = useQueryClient();
  const [draft, setDraft] = useState<Draft | null>(null);

  const INITIAL_PROMPT = `You are an assistant that manages records of bank movements. You must be as precise as possible, so no errors are made. Today's date is ${getTodayDate()} Answer always in spanish. Nevertheless, you can think. To do so, you must use <think> tags. Take your time and break down the problem step by step before answering. You must use <tool_call> tags when calling tools. If a tool call fails, you can always call it again right away. If a current draft is shown below, the user's message may correct or complete it: call addNewExpense again with the full updated values. If the last exchange is shown below, use it to resolve what the user is answering.`

  const agentTools = [
    {
      type: 'function',
      function: {
        name: 'getLastMovement',
        description: 'Returns the last movement added to the database.',
        parameters: {
          type: 'object',
          properties: {}
        }
      }
    },
    {
      type: 'function',
      function: {
        name: 'addNewExpense',
        description: 'Adds a new expense to the database. Cannot be called until all of the parameters are resolved to a value. Clarify with user if something is not clear.',
        parameters: {
          type: 'object',
          properties: {
            name: {
              type: "string",
              description: "The name of the expense. Must be clear on the intent."
            },
            amount: {
              type: "string",
              description: "The amount of the expense. Must be a positive number."
            },
            category: {
              type: "string",
              description: "The category of the expense.",
              enum: ALLOWED_CATEGORIES
            },
            date: {
              type: "string",
              description: "The date in YYYY-MM-DD format of the expense."
            },
          }
        }
      }
    },
    {
      type: 'function',
      function: {
        name: 'getCurrentDate',
        description: 'Returns the current date.',
        parameters: {
          type: 'object',
          properties: {}
        }
      }
    },
  ] as const

  const toolFunctions = {
    "getLastMovement": async () => {
      const movement = await getLastMovement();
      
      return JSON.stringify(movement);
    },
    // Stages a draft for the user to review; nothing is written until confirmDraft().
    "addNewExpense": async (params: any) => {
      // Expenses are stored as negative amounts. Set the amount after the spread so the
      // model's positive value can't overwrite the sign.
      const { data, success, error } = MovementInsertSchema.safeParse({
        ...params,
        amount: -Math.abs(parseAmount(params?.amount)),
      });

      if (!success) {
        return JSON.stringify(error);
      }

      setDraft({ status: 'review', values: data });
      return JSON.stringify({
        status: 'pending_user_confirmation',
        message: 'El gasto se mostró al usuario para revisión. Aún no está guardado; el usuario lo confirmará o corregirá.',
        draft: data,
      });
    },
    "getCurrentDate": async () => {
      const localDate = getTodayDate();

      return localDate;
    }
  }

  const agent = useAgent(
    { systemPrompt: INITIAL_PROMPT, tools: agentTools, toolFunctions },
    {
      // Only an unsaved draft is carried; saved or discarded ones must not leak into the next expense.
      buildContext: () =>
        draft?.status === 'review'
          ? `Borrador actual (sin guardar): ${JSON.stringify(draft.values)}`
          : null,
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