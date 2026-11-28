import { act, renderHook } from '@testing-library/react-native';
import { useNativeModel } from './provider';

// Releasing native contexts is what this hook is for, so the engines here are plain objects.
function deferredModel() {
  let resolve!: () => void;
  let reject!: (err: Error) => void;
  const release = jest.fn();
  const loaded = { engine: { name: 'engine' }, release };
  const load = jest.fn(
    (onProgress: (progress: number) => void) =>
      new Promise<typeof loaded>((res, rej) => {
        onProgress(40);
        resolve = () => res(loaded);
        reject = rej;
      }),
  );
  return { load, release, resolve: () => resolve(), reject: (err: Error) => reject(err) };
}

describe('useNativeModel', () => {
  it('reports the download progress, then the engine once loaded', async () => {
    const model = deferredModel();
    const hook = await renderHook(() => useNativeModel(model.load));

    expect(hook.result.current.status).toEqual({ isReady: false, error: null, downloadProgress: 40 });
    expect(hook.result.current.engine).toBeNull();

    await act(async () => model.resolve());
    expect(hook.result.current.status.isReady).toBe(true);
    expect(hook.result.current.engine).toEqual({ name: 'engine' });
  });

  it('reports a load failure', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => {});
    const model = deferredModel();
    const hook = await renderHook(() => useNativeModel(model.load));

    await act(async () => model.reject(new Error('no space left')));

    expect(hook.result.current.status).toEqual({ isReady: false, error: 'no space left', downloadProgress: 40 });
    jest.restoreAllMocks();
  });

  it('releases the model on unmount', async () => {
    const model = deferredModel();
    const hook = await renderHook(() => useNativeModel(model.load));
    await act(async () => model.resolve());

    await act(async () => hook.unmount());

    expect(model.release).toHaveBeenCalledTimes(1);
  });

  it('releases a model that finishes loading after unmount', async () => {
    const model = deferredModel();
    const hook = await renderHook(() => useNativeModel(model.load));

    await act(async () => hook.unmount());
    expect(model.release).not.toHaveBeenCalled();
    await act(async () => model.resolve());

    expect(model.release).toHaveBeenCalledTimes(1);
  });
});
