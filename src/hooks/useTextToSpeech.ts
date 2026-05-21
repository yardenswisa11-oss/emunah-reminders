import { useEffect, useRef, useState, useCallback } from "react";

/**
 * Hebrew TTS using the browser's built-in SpeechSynthesis API.
 * Free, no API key required, works offline on supported browsers.
 */
export function useTextToSpeech() {
  const [speaking, setSpeaking] = useState(false);
  const [supported, setSupported] = useState(false);
  const voiceRef = useRef<SpeechSynthesisVoice | null>(null);
  const utterRef = useRef<SpeechSynthesisUtterance | null>(null);

  useEffect(() => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      setSupported(false);
      return;
    }
    setSupported(true);

    const pickVoice = () => {
      const voices = window.speechSynthesis.getVoices();
      // Prefer Hebrew voices
      const heb =
        voices.find((v) => v.lang?.toLowerCase().startsWith("he")) ||
        voices.find((v) => v.lang?.toLowerCase().includes("iw"));
      voiceRef.current = heb || voices[0] || null;
    };

    pickVoice();
    window.speechSynthesis.addEventListener("voiceschanged", pickVoice);
    return () => {
      window.speechSynthesis.removeEventListener("voiceschanged", pickVoice);
      window.speechSynthesis.cancel();
    };
  }, []);

  const stop = useCallback(() => {
    if (!supported) return;
    window.speechSynthesis.cancel();
    setSpeaking(false);
  }, [supported]);

  const speak = useCallback(
    (text: string, opts?: { rate?: number; pitch?: number }) => {
      if (!supported || !text.trim()) return;
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = voiceRef.current?.lang || "he-IL";
      if (voiceRef.current) u.voice = voiceRef.current;
      u.rate = opts?.rate ?? 0.92;
      u.pitch = opts?.pitch ?? 1;
      u.onend = () => setSpeaking(false);
      u.onerror = () => setSpeaking(false);
      utterRef.current = u;
      setSpeaking(true);
      window.speechSynthesis.speak(u);
    },
    [supported],
  );

  return { speak, stop, speaking, supported };
}
