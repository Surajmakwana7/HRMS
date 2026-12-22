// Voice with the browser's own Web Speech API — no backend, no extra
// dependency, no audio leaves the machine. Chrome and Edge support it;
// Firefox does not, so every caller has to cope with `supported === false`.
import { useCallback, useEffect, useRef, useState } from "react";

const Recognition =
  typeof window !== "undefined" &&
  (window.SpeechRecognition || window.webkitSpeechRecognition);

export function useVoice({ onFinalTranscript }) {
  const [listening, setListening] = useState(false);
  const [interim, setInterim] = useState("");
  const [speaking, setSpeaking] = useState(false);
  const recognitionRef = useRef(null);
  const finalRef = useRef(onFinalTranscript);
  finalRef.current = onFinalTranscript;

  // Two different reasons dictation can be unavailable, and they need
  // different advice. On a plain-HTTP page served from anything but
  // localhost, Chrome removes the microphone APIs altogether -- there is no
  // permission to grant, so telling someone to "allow the mic" is useless.
  const secure = typeof window !== "undefined" && window.isSecureContext;
  const supported = Boolean(Recognition) && secure;
  const unavailableBecause = Recognition
    ? (secure ? "" : "insecure")
    : "browser";
  const canSpeak = typeof window !== "undefined" && "speechSynthesis" in window;

  useEffect(() => {
    if (!supported) return undefined;

    const recognition = new Recognition();
    recognition.lang = "en-IN";
    recognition.continuous = false;
    recognition.interimResults = true;

    recognition.onresult = (event) => {
      let finalText = "";
      let draft = "";
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        const chunk = event.results[i][0].transcript;
        if (event.results[i].isFinal) finalText += chunk;
        else draft += chunk;
      }
      setInterim(draft);
      if (finalText.trim()) {
        setInterim("");
        finalRef.current?.(finalText.trim());
      }
    };
    recognition.onend = () => { setListening(false); setInterim(""); };
    recognition.onerror = () => { setListening(false); setInterim(""); };

    recognitionRef.current = recognition;
    return () => { try { recognition.abort(); } catch { /* already stopped */ } };
  }, [supported]);

  const start = useCallback(() => {
    if (!recognitionRef.current || listening) return;
    // Never listen and talk at once, or it transcribes its own voice.
    if (canSpeak) window.speechSynthesis.cancel();
    try { recognitionRef.current.start(); setListening(true); } catch { /* already started */ }
  }, [listening, canSpeak]);

  const stop = useCallback(() => {
    if (!recognitionRef.current) return;
    try { recognitionRef.current.stop(); } catch { /* already stopped */ }
    setListening(false);
  }, []);

  const speak = useCallback((text) => {
    if (!canSpeak || !text) return;
    window.speechSynthesis.cancel();
    // Markdown is for the eye; strip it before it gets read aloud.
    const spoken = text
      .replace(/\*\*/g, "")
      .replace(/[*_`#]/g, "")
      .replace(/§/g, " section ")
      .trim();
    const utterance = new window.SpeechSynthesisUtterance(spoken);
    utterance.lang = "en-IN";
    utterance.onend = () => setSpeaking(false);
    utterance.onerror = () => setSpeaking(false);
    setSpeaking(true);
    window.speechSynthesis.speak(utterance);
  }, [canSpeak]);

  const hush = useCallback(() => {
    if (canSpeak) window.speechSynthesis.cancel();
    setSpeaking(false);
  }, [canSpeak]);

  return { supported, unavailableBecause, canSpeak, listening, interim, speaking, start, stop, speak, hush };
}
