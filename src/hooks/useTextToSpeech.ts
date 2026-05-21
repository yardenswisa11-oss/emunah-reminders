import { useEffect, useRef, useState, useCallback } from "react";

/**
 * Hebrew TTS using the browser's built-in SpeechSynthesis API.
 * Chunks long texts to avoid iOS/Safari truncation, and falls back
 * to any available voice when no Hebrew voice is installed.
 */
export function useTextToSpeech() {
  const [speaking, setSpeaking] = useState(false);
  const [supported, setSupported] = useState(false);
  const voiceRef = useRef<SpeechSynthesisVoice | null>(null);
  const queueRef = useRef<string[]>([]);
  const stoppedRef = useRef(false);

  const pickVoice = useCallback(() => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    const voices = window.speechSynthesis.getVoices();
    const heb =
      voices.find((v) => v.lang?.toLowerCase().startsWith("he")) ||
      voices.find((v) => v.lang?.toLowerCase().includes("iw"));
    voiceRef.current = heb || voices[0] || null;
  }, []);

  useEffect(() => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      setSupported(false);
      return;
    }
    setSupported(true);
    pickVoice();
    window.speechSynthesis.addEventListener("voiceschanged", pickVoice);
    return () => {
      window.speechSynthesis.removeEventListener("voiceschanged", pickVoice);
      window.speechSynthesis.cancel();
    };
  }, [pickVoice]);

  const stop = useCallback(() => {
    if (!supported) return;
    stoppedRef.current = true;
    queueRef.current = [];
    window.speechSynthesis.cancel();
    setSpeaking(false);
  }, [supported]);

  const speakChunk = useCallback((opts?: { rate?: number; pitch?: number }) => {
    if (stoppedRef.current) return;
    const next = queueRef.current.shift();
    if (!next) {
      setSpeaking(false);
      return;
    }
    const u = new SpeechSynthesisUtterance(next);
    if (voiceRef.current) {
      u.voice = voiceRef.current;
      u.lang = voiceRef.current.lang || "he-IL";
    } else {
      u.lang = "he-IL";
    }
    u.rate = opts?.rate ?? 0.92;
    u.pitch = opts?.pitch ?? 1;
    u.onend = () => speakChunk(opts);
    u.onerror = () => speakChunk(opts);
    window.speechSynthesis.speak(u);
  }, []);

  const speak = useCallback(
    (text: string, opts?: { rate?: number; pitch?: number }) => {
      if (!supported || !text.trim()) return;
      window.speechSynthesis.cancel();
      // Make sure voice is selected (iOS sometimes loads late)
      if (!voiceRef.current) pickVoice();

      // Split into manageable chunks to avoid Safari/iOS cutting long utterances
      const chunks = text
        .split(/(?<=[.!?׃׀\n])\s+|(?<=[,;:،])\s+/)
        .flatMap((s) => {
          const trimmed = s.trim();
          if (!trimmed) return [];
          if (trimmed.length <= 180) return [trimmed];
          // Hard split very long segments
          const parts: string[] = [];
          for (let i = 0; i < trimmed.length; i += 160) {
            parts.push(trimmed.slice(i, i + 160));
          }
          return parts;
        });

      queueRef.current = chunks;
      stoppedRef.current = false;
      setSpeaking(true);
      speakChunk(opts);
    },
    [supported, pickVoice, speakChunk],
  );

  return { speak, stop, speaking, supported };
}
