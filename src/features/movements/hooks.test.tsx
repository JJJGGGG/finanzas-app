import { queryKeys } from '@/hooks/queryKeys';
import { ServicesContext } from '@/hooks/services';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import type { ReactNode } from 'react';
import { ZodError } from 'zod';
import { useMovements, useRecordMovement } from './hooks';
import type { Movement } from './model';
import { createFakeMovementRepository } from './repository.fake';
import { createMovementService } from './service';

const expense = { name: 'Almuerzo', amount: -4500, category: 'Comida', date: '2026-11-25' };

function setup(initial: Movement[] = []) {
  const services = { movements: createMovementService({ movements: createFakeMovementRepository(initial) }) };
  // No gc timer, so Jest can exit after the run
  const queryClient = new QueryClient({ defaultOptions: { queries: { gcTime: Infinity, retry: false } } });
  const invalidate = jest.spyOn(queryClient, 'invalidateQueries');
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>
      <ServicesContext.Provider value={services}>{children}</ServicesContext.Provider>
    </QueryClientProvider>
  );
  return { wrapper, invalidate };
}

describe('useMovements', () => {
  it('returns [] until the first load resolves, then the movements', async () => {
    const { wrapper } = setup([{ id: 1, ...expense }]);
    const { result } = await renderHook(() => useMovements(), { wrapper });
    expect(result.current.data).toEqual([]);
    await waitFor(() => expect(result.current.data).toEqual([{ id: 1, ...expense }]));
  });

  it('is loading until the first load resolves', async () => {
    const { wrapper } = setup([{ id: 1, ...expense }]);
    const { result } = await renderHook(() => useMovements(), { wrapper });
    expect(result.current.isLoading).toBe(true);
    expect(result.current.isPending).toBe(true);
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.isPending).toBe(false);
  });
});

describe('useRecordMovement', () => {
  it('saves the movement and refreshes the movement list before resolving', async () => {
    const { wrapper, invalidate } = setup();
    const { result } = await renderHook(() => ({ list: useMovements(), record: useRecordMovement() }), { wrapper });
    await waitFor(() => expect(result.current.list.data).toEqual([]));

    let saved: Movement | undefined;
    await act(async () => {
      saved = await result.current.record.mutateAsync(expense);
    });

    expect(saved).toEqual({ id: 1, ...expense });
    expect(invalidate).toHaveBeenCalledWith({ queryKey: queryKeys.movements.all });
    expect(result.current.list.data).toEqual([saved]);
  });

  it('rejects with the ZodError of invalid input', async () => {
    const { wrapper, invalidate } = setup();
    const { result } = await renderHook(() => useRecordMovement(), { wrapper });

    await act(async () => {
      await expect(result.current.mutateAsync({ ...expense, name: 'P' })).rejects.toBeInstanceOf(ZodError);
    });
    expect(invalidate).not.toHaveBeenCalled();
  });
});
