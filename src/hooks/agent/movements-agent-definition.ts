import { ALLOWED_CATEGORIES, MovementInsertSchema } from "@/db/schema";
import { parseAmount } from "@/utils/money/format-money";
import type { Language } from "@/utils/settings/language-setting";

// Pure definition of the movements agent (prompt, tool schemas, tool functions).
// No React, DB or native imports, so it can run in Jest and in the desktop evals.

export type DraftValues = { name: string; amount: number; category: string; date: string };

const REPLY_LANGUAGE: Record<Language, string> = { es: 'Spanish', en: 'English' };

export function buildMovementsSystemPrompt(today: string, language: Language): string {
  return `You are an assistant that manages records of bank movements. You must be as precise as possible, so no errors are made. Today's date is ${today} Answer always in ${REPLY_LANGUAGE[language]}. Nevertheless, you can think. To do so, you must use <think> tags. Take your time and break down the problem step by step before answering. You must use <tool_call> tags when calling tools. If a tool call fails, you can always call it again right away. If a current draft is shown below, the user's message may correct or complete it: call addNewExpense again with the full updated values. If the last exchange is shown below, use it to resolve what the user is answering.`;
}

export const MOVEMENTS_AGENT_TOOLS = [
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
] as const;

// Only an unsaved draft is carried; saved or discarded ones must not leak into the next expense.
export function describeDraft(values: DraftValues | null | undefined): string | null {
  return values ? `Borrador actual (sin guardar): ${JSON.stringify(values)}` : null;
}

export interface MovementsToolDeps {
  getLastMovement: () => Promise<unknown>;
  // Shows the draft to the user for confirmation. Must never write to the DB.
  stageDraft: (values: DraftValues) => void;
  getToday: () => string;
}

export function createMovementsToolFunctions({ getLastMovement, stageDraft, getToday }: MovementsToolDeps) {
  return {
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

      stageDraft(data);
      return JSON.stringify({
        status: 'pending_user_confirmation',
        message: 'El gasto se mostró al usuario para revisión. Aún no está guardado; el usuario lo confirmará o corregirá.',
        draft: data,
      });
    },
    "getCurrentDate": async () => {
      return getToday();
    }
  };
}
