import { NewMovementSchema } from "@/features/movements/model";
import { parseAmount } from "@/utils/money/format-money";
import type { Language } from "@/utils/settings/language-setting";
import { ToolError } from "./common/run-agent";

// Pure definition of the movements agent (prompt, tool schemas, tool functions).
// No React, DB or native imports, so it can run in Jest and in the desktop evals.

// `category` is '' until the user picks one in the ConfirmationCard.
export type DraftValues = { name: string; amount: number; category: string; date: string };

const REPLY_LANGUAGE: Record<Language, string> = { es: 'Spanish', en: 'English' };

// The chat reply when a draft is staged (addNewExpense ends the run, see end_in_tool_use).
export const STAGED_REPLY: Record<Language, string> = {
  es: 'Revisa el gasto y confírmalo.',
  en: 'Review the expense and confirm it.',
};

// Localized example phrasings; the instructions and reasons stay in English.
// Never copy eval case sentences here, so the eval keeps measuring generalization.
const ADD_EXPENSE_EXAMPLES: Record<Language, string> = {
  es: `'me compré un jarabe para la tos por 6.990' → {name:'Jarabe para la tos',amount:'6990'} (the dot separates thousands); 'la entrada al museo me salió cuatro mil doscientos' → {name:'Entrada museo',amount:'4200'} (spoken number as digits, every part kept); 'pedí un café en Starbucks por 3500' → {name:'Café Starbucks',amount:'3500'} (the store name is kept); 'anota la bencina' → {name:'Bencina'} → error amount missing (call anyway; the tool reports what's missing)`,
  en: `'got cough syrup for 6,990' → {name:'Cough syrup',amount:'6990'} (the comma separates thousands); 'the museum ticket cost me four thousand two hundred' → {name:'Museum ticket',amount:'4200'} (spoken number as digits, every part kept); 'got a coffee at Starbucks for 3500' → {name:'Coffee Starbucks',amount:'3500'} (the store name is kept); 'log the gas' → {name:'Gas'} → error amount missing (call anyway; the tool reports what's missing)`,
};

export function buildMovementsSystemPrompt(language: Language): string {
  return `You record the user's expenses. Always answer in ${REPLY_LANGUAGE[language]}. Call tools inside <tool_call> tags. When the user reports a spend, call addNewExpense with what they said, even if something is missing. If addNewExpense returns an error you can fix (a format), fix the arguments and call it again; if a value is missing, reply in one short sentence saying what is missing and asking the user to say the whole expense again. If the message is not an expense, reply in one short sentence without calling a tool.`;
}

export function buildMovementsAgentTools(language: Language) {
  return [
    {
      type: 'function',
      end_in_tool_use: true,
      function: {
        name: 'addNewExpense',
        description: `Shows the user an expense draft to confirm; does not save. Call it when the user reports a spend. Not for income or questions. On success the user sees the draft; otherwise it returns status error with the missing or invalid fields. Examples: ${ADD_EXPENSE_EXAMPLES[language]}`,
        parameters: {
          type: 'object',
          properties: {
            name: { type: "string", description: "What was bought or where, as the user said it, 2+ chars. E.g. 'Pan'." },
            amount: { type: "string", description: "Positive pesos as digits. E.g. '4500'." },
          }
        }
      }
    },
  ] as const;
}

// What each addNewExpense field needs, sent back to the model when it's invalid.
const FIELD_NEEDS: Record<string, string> = {
  name: 'needs 2+ chars',
  amount: 'needs digits',
};

const DraftInputSchema = NewMovementSchema.pick({ name: true, amount: true });

export interface MovementsToolDeps {
  // Shows the draft to the user for confirmation. Must never write to the DB.
  stageDraft: (values: DraftValues) => void;
  getToday: () => string;
  language: Language;
}

export function createMovementsToolFunctions({ stageDraft, getToday, language }: MovementsToolDeps) {
  return {
    // Stages a draft for the user to review; nothing is written until confirmDraft().
    // The date is today and the category is left for the user; both are set in the card.
    "addNewExpense": async (params: any) => {
      // Expenses are stored as negative amounts. Set the amount after the spread so the
      // model's positive value can't overwrite the sign.
      const { data, success, error } = DraftInputSchema.safeParse({
        ...params,
        amount: -Math.abs(parseAmount(params?.amount)),
      });

      // A short error per field, so the model can fix the arguments or tell the user.
      if (!success) {
        const errors: Record<string, string> = {};
        for (const issue of error.issues) {
          const field = String(issue.path[0]);
          const given = params?.[field];
          errors[field] = given === undefined ? `missing; ${FIELD_NEEDS[field]}` : `${FIELD_NEEDS[field]}, got ${JSON.stringify(given)}`;
        }
        throw new ToolError(JSON.stringify({ status: 'error', errors }));
      }

      stageDraft({ name: data.name, amount: data.amount, category: '', date: getToday() });
      return STAGED_REPLY[language];
    },
  };
}
