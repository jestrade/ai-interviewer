const cancel = jest.fn();
const speak = jest.fn();

class FakeUtterance {
  constructor(public text: string) {}
}

/** Loads a fresh copy of the module, as a page reload would. */
const loadSpeech = async () => {
  jest.resetModules();
  return import("@/lib/speech");
};

beforeEach(() => {
  jest.clearAllMocks();
  localStorage.clear();
  Object.defineProperty(window, "speechSynthesis", { value: { cancel, speak }, configurable: true });
  Object.defineProperty(globalThis, "SpeechSynthesisUtterance", { value: FakeUtterance, configurable: true });
});

describe("speech mute", () => {
  it("speaks when not muted", async () => {
    const { speakText } = await loadSpeech();
    speakText("Hello");
    expect(speak).toHaveBeenCalledTimes(1);
  });

  it("stays silent while muted and stops current speech when muting", async () => {
    const { speakText, setSpeechMuted } = await loadSpeech();
    setSpeechMuted(true);
    expect(cancel).toHaveBeenCalled();

    speakText("Hello");
    expect(speak).not.toHaveBeenCalled();
  });

  it("notifies subscribers and remembers the setting across reloads", async () => {
    const first = await loadSpeech();
    const listener = jest.fn();
    first.subscribeToSpeechMuted(listener);
    first.setSpeechMuted(true);
    expect(listener).toHaveBeenCalledTimes(1);

    expect((await loadSpeech()).isSpeechMuted()).toBe(true);
  });
});
