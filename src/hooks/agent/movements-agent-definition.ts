import { ALLOWED_CATEGORIES, MovementInsertSchema } from "@/db/schema";
import { shiftDate } from "@/utils/dates/date-tools";
import { parseAmount } from "@/utils/money/format-money";
import type { Language } from "@/utils/settings/language-setting";

// Pure definition of the movements agent (prompt, tool schemas, tool functions).
// No React, DB or native imports, so it can run in Jest and in the desktop evals.

export type DraftValues = { name: string; amount: number; category: string; date: string };

const REPLY_LANGUAGE: Record<Language, string> = { es: 'Spanish', en: 'English' };

// Localized example phrasings and replies (see agent-prompts.md). The instructions stay in English.
// Never copy eval case sentences here, so the eval keeps measuring generalization.
const PROMPT_EXAMPLES: Record<Language, { staged: string }> = {
  es: {
    staged: 'Revisa el gasto y confírmalo.',
  },
  en: {
    staged: 'Review the expense and confirm it.',
  },
};

const TOOL_EXAMPLES: Record<Language, { getDateFromToday: string; addNewExpense: string; getLastMovement: string; category: string }> = {
  es: {
    getDateFromToday: `'hoy' → {}; 'ayer' → {dayDelta:-1}; 'la semana pasada' → {weekDelta:-1}; 'el lunes', when {} returned Wednesday → {dayDelta:-2}; 'el 20 de diciembre', when {} returned 2026-02-10 → {}, then use 2025-12-20.`,
    addNewExpense: `'me compré un jarabe para la tos por 6.990' → {name:'Jarabe para la tos',amount:'6990',category:'Salud'}; 'entradas al recital para dos, ochenta y cinco mil' → {name:'Entradas recital',amount:'85000',category:'Entretención'}; 'almorcé sushi con los de la pega, como 10 mil' → {name:'Sushi',amount:'10000',category:'Comida'}; 'arreglé la bici en el taller, 25 lucas' → {name:'Arreglo bicicleta',amount:'25000',category:'Otros'}; 'pagué el arriendo del estacionamiento' → no call, ask "¿Cuánto fue?"`,
    getLastMovement: `user: '¿qué fue lo último que anoté?' → {}`,
    category: 'dentista, kinesiólogo → Salud; pan, café → Comida; concierto, Netflix → Entretención; bencina, peluquería → Otros',
  },
  en: {
    getDateFromToday: `'today' → {}; 'yesterday' → {dayDelta:-1}; 'last week' → {weekDelta:-1}; 'on Monday', when {} returned Wednesday → {dayDelta:-2}; 'on December 20', when {} returned 2026-02-10 → {}, then use 2025-12-20.`,
    addNewExpense: `'got cough syrup for 6,990' → {name:'Cough syrup',amount:'6990',category:'Salud'}; 'two tickets to the gig, eighty-five thousand' → {name:'Gig tickets',amount:'85000',category:'Entretención'}; 'sushi lunch with work people, about 10k' → {name:'Sushi',amount:'10000',category:'Comida'}; 'got the bike fixed at the shop, 25k' → {name:'Bike repair',amount:'25000',category:'Otros'}; 'paid the parking rent' → no call, ask "How much was it?"`,
    getLastMovement: `user: 'what did I log last?' → {}`,
    category: 'dentist, physio → Salud; bread, coffee → Comida; concert, Netflix → Entretención; gas, haircut → Otros',
  },
};

export function buildMovementsSystemPrompt(language: Language): string {
  const examples = PROMPT_EXAMPLES[language];
  return `You record the user's bank movements. Always answer in ${REPLY_LANGUAGE[language]}. Think inside <think> tags, then call tools inside <tool_call> tags. If a tool returns an error, fix the arguments and call it again. If a value you need is missing or unclear, ask one short question. If the last exchange is shown below, use it to resolve what the user is answering. After addNewExpense returns pending_user_confirmation, reply with one short sentence without repeating the values, e.g. "${examples.staged}"`;
}

export function buildMovementsAgentTools(language: Language) {
  const examples = TOOL_EXAMPLES[language];
  return [
    {
      type: 'function',
      function: {
        name: 'getLastMovement',
        description: `Returns the last added movement as JSON (id, name, amount negative for expenses, category, date), or null if none. Call it only when the user asks about a movement already logged; never for a new expense (use addNewExpense). Read-only; cannot edit, delete or search. Example: ${examples.getLastMovement}`,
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
        description: `Shows the user an expense draft to confirm; does not save. Call it when the user reports a spend and you know the item and the amount. Leave out date for today; for another day, get it from getDateFromToday first. Not for income or questions; if the item or amount is missing, ask. Returns pending_user_confirmation with the draft, or status error with the fields to fix. Examples: ${examples.addNewExpense}`,
        parameters: {
          type: 'object',
          properties: {
            name: { type: "string", description: "What was bought, 2+ chars. E.g. 'Sushi'." },
            amount: { type: "string", description: "Positive pesos as digits. E.g. '4500'." },
            category: { type: "string", description: `Closest; Otros if none fits. E.g. ${examples.category}.`, enum: ALLOWED_CATEGORIES },
            date: { type: "string", description: "YYYY-MM-DD from getDateFromToday; omit for today." },
          }
        }
      }
    },
    {
      type: 'function',
      function: {
        name: 'getDateFromToday',
        description: `Returns {date:'YYYY-MM-DD',weekday} for today, or today shifted by the deltas (they add up). Call it before addNewExpense to get the expense date. For a weekday, call it with no deltas first to learn today's weekday. For an explicit date, call it with no deltas to get the year, and use the most recent past date. Examples: ${examples.getDateFromToday}`,
        parameters: {
          type: 'object',
          properties: {
            dayDelta: { type: 'integer', description: 'Days to add, negative for past. E.g. -1.' },
            weekDelta: { type: 'integer', description: 'Weeks to add. E.g. -1.' },
            monthDelta: { type: 'integer', description: 'Months to add. E.g. -1.' },
          }
        }
      }
    },
  ] as const;
}

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

// What each addNewExpense field needs, sent back to the model when it's invalid.
const FIELD_NEEDS: Record<string, string> = {
  name: 'needs 2+ chars',
  amount: 'needs digits',
  category: 'needs an allowed category',
  date: 'needs YYYY-MM-DD from getDateFromToday',
};

const DATE_DELTAS = ['dayDelta', 'weekDelta', 'monthDelta'] as const;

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

      return JSON.stringify(movement ?? null);
    },
    // Stages a draft for the user to review; nothing is written until confirmDraft().
    "addNewExpense": async (params: any) => {
      // Expenses are stored as negative amounts. Set the amount after the spread so the
      // model's positive value can't overwrite the sign.
      // A missing date means today, so the model can skip the date tool for same-day expenses.
      const date = params?.date === undefined || params?.date === null || params?.date === '' ? getToday() : params.date;
      const { data, success, error } = MovementInsertSchema.safeParse({
        ...params,
        amount: -Math.abs(parseAmount(params?.amount)),
        date,
      });

      // A short error per field, so the model can fix the arguments and call again.
      if (!success) {
        const errors: Record<string, string> = {};
        for (const issue of error.issues) {
          const field = String(issue.path[0]);
          const given = params?.[field];
          errors[field] = given === undefined ? `missing; ${FIELD_NEEDS[field]}` : `${FIELD_NEEDS[field]}, got ${JSON.stringify(given)}`;
        }
        return JSON.stringify({ status: 'error', errors });
      }

      stageDraft(data);
      return JSON.stringify({
        status: 'pending_user_confirmation',
        draft: data,
      });
    },
    // The model may send the deltas as strings; anything that isn't an integer is an error to fix.
    "getDateFromToday": async (params: any) => {
      const deltas: Record<string, number> = {};
      for (const key of DATE_DELTAS) {
        const raw = params?.[key];
        if (raw === undefined || raw === null || raw === '') continue;
        const value = Number(raw);
        if (!Number.isInteger(value)) return JSON.stringify({ error: `${key} must be an integer`, received: raw });
        deltas[key] = value;
      }
      const date = shiftDate(getToday(), deltas);
      return JSON.stringify({ date, weekday: WEEKDAYS[new Date(`${date}T00:00:00Z`).getUTCDay()] });
    }
  };
}
