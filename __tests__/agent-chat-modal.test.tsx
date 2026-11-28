// Characterizes the voice agent screen from audio to saved movement, before Phase 4 moves it.
// Lives outside src/app/ because expo-router would load a test file there as a route.
// Native pieces are faked: the microphone hands over a buffer, Whisper returns a fixed text,
// and the model is scripted. Saving goes through the real movement service and an in-memory db.
// Only the native seams (Whisper, microphone) and the dev flag are module mocks: when Phase 4
// moves those hooks, update these three paths and nothing else.
import VoiceAgentApp from '@/app/agent-chat-modal';
import { createServices, type Services } from '@/container';
import { createTestDb } from '@/test/testDb';
import { addNewExpenseTurn, scriptedLLM } from '@/test-utils/fake-llm';
import { agentWrapper } from '@/test-utils/providers';
import { QueryClient } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';

const mockTranscribe = jest.fn();
const mockStart = jest.fn(async () => {});

jest.mock('@/hooks/use-whisper', () => ({ useWhisper: () => ({ transcribe: mockTranscribe }) }));
// Releasing the button hands a recorded buffer to the screen's callback, as the real hook does.
jest.mock('@/hooks/use-microphone-recording', () => ({
  useMicrophoneRecording: (callback: (audio: ArrayBuffer) => Promise<void>) => [
    mockStart,
    async () => callback(new ArrayBuffer(8)),
    false,
  ],
}));
jest.mock('@/config/app-config', () => ({ ...jest.requireActual('@/config/app-config'), isWhisperBenchmarkRecording: () => false }));
jest.mock('react-native-safe-area-context', () => require('react-native-safe-area-context/jest/mock').default);

const TRANSCRIPT = 'Gasté 4.500 en un almuerzo';

let services: Services;
let queryClient: QueryClient;

// Only Date is faked, so "today" is 2026-11-25 wherever the code reads the clock; timers stay real.
const REAL_TIMERS = ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'setImmediate', 'clearImmediate',
  'nextTick', 'queueMicrotask', 'hrtime', 'performance', 'requestAnimationFrame', 'cancelAnimationFrame',
  'requestIdleCallback', 'cancelIdleCallback'] as const;

beforeEach(async () => {
  jest.useFakeTimers({ now: new Date(2026, 10, 25, 12), doNotFake: [...REAL_TIMERS] });
  mockTranscribe.mockReset().mockResolvedValue({ text: TRANSCRIPT, language: 'es', model: 'ggml-small.bin', ms: 1 });
  mockStart.mockReset().mockResolvedValue(undefined);
  services = createServices(await createTestDb());
  queryClient = new QueryClient();
});

// Cached queries hold gc timers that keep a single-file Jest run from exiting.
afterEach(() => {
  queryClient.clear();
  jest.useRealTimers();
  jest.restoreAllMocks();
});

// The screen logs the error it shows; this keeps the expected log out of the output and checks it.
const expectLoggedError = () => jest.spyOn(console, 'error').mockImplementation(() => {});

type AskLLM = ReturnType<typeof scriptedLLM>['askLLM'];

async function renderScreen(askLLM: AskLLM) {
  await render(<VoiceAgentApp />, { wrapper: agentWrapper(askLLM, queryClient, services) });
}

async function speak() {
  const button = screen.getByLabelText('Mantén presionado para dictar un gasto');
  await fireEvent(button, 'pressIn');
  await fireEvent(button, 'pressOut');
}

describe('voice agent screen', () => {
  it('turns speech into a draft, and saves it only when the user confirms', async () => {
    await renderScreen(scriptedLLM([addNewExpenseTurn({ name: 'Almuerzo', amount: '4.500' })]).askLLM);
    expect(screen.getByText('¿Qué gasto quieres registrar?')).toBeTruthy();

    await speak();

    expect(mockTranscribe).toHaveBeenCalledWith(expect.any(ArrayBuffer));
    expect(await screen.findByLabelText(`Tú: ${TRANSCRIPT}`)).toBeTruthy();
    expect(screen.getByLabelText('Asistente: Revisa el gasto y confírmalo.')).toBeTruthy();
    expect(screen.getByText('Revisa antes de guardar')).toBeTruthy();
    // The microphone stays locked while the draft is open, and nothing is saved yet.
    expect(screen.getByLabelText('Guarda o descarta el gasto primero').props.accessibilityState).toMatchObject({ disabled: true });
    expect(await services.movements.list()).toEqual([]);

    await fireEvent.press(screen.getByLabelText('Comida'));
    await fireEvent.press(screen.getByLabelText('Guardar'));

    expect(await screen.findByText('Guardado: Almuerzo')).toBeTruthy();
    expect(await services.movements.list()).toEqual([
      expect.objectContaining({ name: 'Almuerzo', amount: -4500, category: 'Comida', date: '2026-11-25' }),
    ]);
    expect(screen.getByLabelText('Mantén presionado para dictar un gasto').props.accessibilityState).toMatchObject({ disabled: false });
  });

  it('keeps a draft that fails validation open, shows the field error and saves nothing', async () => {
    await renderScreen(scriptedLLM([addNewExpenseTurn({ name: 'Almuerzo', amount: '4.500' })]).askLLM);
    await speak();
    await screen.findByText('Revisa antes de guardar');

    await fireEvent.press(screen.getByLabelText('Nombre: Almuerzo'));
    await fireEvent.changeText(screen.getByDisplayValue('4500'), '');
    await fireEvent.press(screen.getByLabelText('Comida'));
    await fireEvent.press(screen.getByLabelText('Guardar'));

    expect(await screen.findByText('El monto debe ser un número válido')).toBeTruthy();
    expect(screen.getByText('Revisa los campos marcados.')).toBeTruthy();
    expect(screen.getByText('Revisa antes de guardar')).toBeTruthy();
    expect(await services.movements.list()).toEqual([]);
  });

  it('shows the reply and no card when the model finds a value missing', async () => {
    mockTranscribe.mockResolvedValue({ text: 'Registra un gasto en comida', language: 'es', model: 'ggml-small.bin', ms: 1 });
    await renderScreen(scriptedLLM([addNewExpenseTurn({ name: 'Comida' }), { text: 'Falta el monto. Dime el gasto completo.' }]).askLLM);

    await speak();

    expect(await screen.findByLabelText('Asistente: Falta el monto. Dime el gasto completo.')).toBeTruthy();
    expect(screen.queryByText('Revisa antes de guardar')).toBeNull();
    expect(screen.getByLabelText('Mantén presionado para dictar un gasto').props.accessibilityState).toMatchObject({ disabled: false });
  });

  it('shows a generic error with retry when the model fails', async () => {
    const logged = expectLoggedError();
    const askLLM = jest.fn().mockRejectedValue(new Error('Agent is being used.')) as unknown as AskLLM;
    await renderScreen(askLLM);

    await speak();

    expect(await screen.findByText('No se pudo procesar lo que dijiste. Inténtalo de nuevo.')).toBeTruthy();
    expect(logged).toHaveBeenCalledWith(new Error('Agent is being used.'));
    await fireEvent.press(screen.getByText('Reintentar'));
    await waitFor(() => expect(screen.queryByText('No se pudo procesar lo que dijiste. Inténtalo de nuevo.')).toBeNull());
  });

  it('shows the permission error when the microphone is not allowed', async () => {
    const logged = expectLoggedError();
    mockStart.mockRejectedValue(new Error('No permission was given to record audio.'));
    await renderScreen(scriptedLLM([{ text: 'x' }]).askLLM);

    await fireEvent(screen.getByLabelText('Mantén presionado para dictar un gasto'), 'pressIn');

    expect(await screen.findByText('No hay permiso para usar el micrófono. Actívalo en los ajustes del sistema.')).toBeTruthy();
    expect(mockTranscribe).not.toHaveBeenCalled();
    expect(logged).toHaveBeenCalledWith(new Error('No permission was given to record audio.'));
  });
});
