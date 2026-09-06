import { ALLOWED_CATEGORIES } from "@/db/schema";
import { getTodayDate } from "@/utils/dates/date-tools";
import { getLastMovement, registerMovement } from "@/utils/db/movement-repository";
import { useAgent } from "./common/use-agent";


export function useMovementsAgent() {

  const INITIAL_PROMPT = `You are an assistant that manages records of bank movements. You must be as precise as possible, so no errors are made. Today's date is ${getTodayDate()} Answer always in spanish. Nevertheless, you can think. To do so, you must use <think> tags. Take your time and break down the problem step by step before answering. You must use <tool_call> tags when calling tools. If a tool call fails, you can always call it again right away.`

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
    "addNewExpense": async (params: any) => {
      // TODO: revisar esquema con zod
      try {
        const movement = await registerMovement({amount: -params.amount, ...params});

        return JSON.stringify(movement);
      } catch(err) {
        return JSON.stringify(err)
      }
    },
    "getCurrentDate": async () => {
      const localDate = getTodayDate();

      return localDate;
    }
  }

  const agent = useAgent(INITIAL_PROMPT, agentTools, toolFunctions);

  return agent;
}