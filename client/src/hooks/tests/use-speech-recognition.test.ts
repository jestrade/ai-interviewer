import { renderHook, act } from "@testing-library/react";
import { useSpeechRecognition } from "../use-speech-recognition";

jest.mock("@/services/sentry", () => ({ notifyError: jest.fn() }));

const instances: { lang: string; start: jest.Mock }[] = [];

class FakeRecognition {
  lang = "";
  interimResults = true;
  continuous = false;
  onresult = null;
  onerror = null;
  start = jest.fn();
  stop = jest.fn();
  constructor() {
    instances.push(this);
  }
}

beforeEach(() => {
  instances.length = 0;
  Object.defineProperty(window, "webkitSpeechRecognition", { value: FakeRecognition, configurable: true });
  Object.defineProperty(navigator, "language", { value: "es-ES", configurable: true });
  Object.defineProperty(navigator, "languages", { value: ["es-ES", "es"], configurable: true });
});

describe("useSpeechRecognition", () => {
  it("recognizes English even when the browser language is not English", () => {
    const { result } = renderHook(() => useSpeechRecognition(jest.fn()));

    act(() => result.current.start());

    expect(instances).toHaveLength(1);
    expect(instances[0].lang).toBe("en-US");
    expect(instances[0].start).toHaveBeenCalled();
  });
});
