import { db } from "@/db/client";
import { MovementInsertSchema, movements } from "@/db/schema";
import { useQuery } from '@tanstack/react-query';

export async function getLastMovement() {
  const lastMovement = (await db.select().from(movements)).findLast((x) => x.id)

  return lastMovement;
}

export async function registerMovement(input: object) {
  const {data, success, error} = MovementInsertSchema.safeParse(input)

  if(!success) {
    throw error;
  }

  const {date, name, category, amount} = data
  
  const movement = (await db.insert(movements).values({
    date,
    name,
    category,
    amount
  }).returning())

  return movement;
}

const fetchGastos = async () => {
  return await db
    .select()
    .from(movements)
    // .orderBy(desc(movements.date), asc(movements.id));
};

export function useGastos() {
  
  const { data: gastos = [], isLoading, error } = useQuery({
    queryKey: ['gastos'], // Llave de caché para identificar este recurso
    queryFn: fetchGastos,
  });

  return gastos;
}