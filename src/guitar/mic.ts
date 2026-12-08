import { audio } from "./audio";

export interface Mic {
  sampleRate: number;
  /** Fills and returns the latest window of samples. */
  read(): Float32Array;
  stop(): void;
}

export const micSupported = typeof navigator !== "undefined" && !!navigator.mediaDevices?.getUserMedia;

/**
 * Opens the microphone with the phone's voice processing turned off, so a guitar
 * note isn't filtered or gain-ridden. In the Android app the system asks for the
 * microphone permission the first time.
 */
export async function openMic(): Promise<Mic> {
  if (!micSupported) throw new Error("This browser can't use the microphone.");
  const stream = await navigator.mediaDevices.getUserMedia({
    audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
  });
  const ac = audio();
  const src = ac.createMediaStreamSource(stream);
  const analyser = ac.createAnalyser();
  analyser.fftSize = 4096;
  src.connect(analyser);
  const buf = new Float32Array(analyser.fftSize);
  return {
    sampleRate: ac.sampleRate,
    read() {
      analyser.getFloatTimeDomainData(buf);
      return buf;
    },
    stop() {
      src.disconnect();
      stream.getTracks().forEach((t) => t.stop());
    },
  };
}

export function micErrorMessage(e: unknown): string {
  const name = (e as { name?: string })?.name;
  if (name === "NotAllowedError" || name === "SecurityError")
    return "Microphone access was blocked. Allow the microphone for Lingo in your browser or phone settings, then try again.";
  if (name === "NotFoundError") return "No microphone was found.";
  return (e as Error)?.message || "Couldn't open the microphone.";
}
