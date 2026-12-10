const cancel = jest.fn();
const speak = jest.fn();

let voices: { name: string; lang: string }[] = [];
const getVoices = () => voices;

class FakeUtterance {
  lang = "";
  voice: unknown = null;
  constructor(public text: string) {}
}

const spokenUtterance = () => speak.mock.calls[0][0] as FakeUtterance;

/** Loads a fresh copy of the module, as a page reload would. */
const loadSpeech = async () => {
  jest.resetModules();
  return import("@/lib/speech");
};

beforeEach(() => {
  jest.clearAllMocks();
  localStorage.clear();
  voices = [];
  Object.defineProperty(window, "speechSynthesis", { value: { cancel, speak, getVoices }, configurable: true });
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

describe("speech language", () => {
  it("speaks in English with an English voice when the browser prefers another language", async () => {
    voices = [
      { name: "Monica", lang: "es-ES" },
      { name: "Daniel", lang: "en-GB" },
      { name: "Samantha", lang: "en-US" },
    ];
    const { speakText } = await loadSpeech();
    speakText("Hello");

    expect(spokenUtterance().lang).toBe("en-US");
    expect(spokenUtterance().voice).toMatchObject({ name: "Samantha" });
  });

  it("falls back to another English variant when no en-US voice is installed", async () => {
    voices = [
      { name: "Monica", lang: "es-ES" },
      { name: "Daniel", lang: "en_GB" },
    ];
    const { speakText } = await loadSpeech();
    speakText("Hello");

    expect(spokenUtterance().voice).toMatchObject({ name: "Daniel" });
  });

  it("still asks for English when no English voice is available", async () => {
    voices = [{ name: "Monica", lang: "es-ES" }];
    const { speakText } = await loadSpeech();
    speakText("Hello");

    expect(spokenUtterance().lang).toBe("en-US");
    expect(spokenUtterance().voice).toBeNull();
  });
});
