import { queryKeys } from '@/hooks/queryKeys';
import { useServices } from '@/hooks/services';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

/** `data` is [] until the first load resolves; `isLoading` and `isPending` keep their usual meaning. */
export function useMovements() {
  const { movements } = useServices();
  const query = useQuery({ queryKey: queryKeys.movements.all, queryFn: () => movements.list() });
  return { ...query, data: query.data ?? [] };
}

/** mutateAsync resolves after the movement list is refetched, and rejects with the service's ZodError. */
export function useRecordMovement() {
  const { movements } = useServices();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: unknown) => movements.record(input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.movements.all }),
  });
}
