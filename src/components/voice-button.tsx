"use client";

import { Mic } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { cn } from "@/lib/utils";

type SpeechResult = { isFinal: boolean; 0: { transcript: string } };
type SpeechEvent = { results: ArrayLike<SpeechResult> & { length: number } };
type SpeechEngine = {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  start: () => void;
  stop: () => void;
  onresult: ((event: SpeechEvent) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
};

function recognitionCtor(): (new () => SpeechEngine) | null {
  if (typeof window === "undefined") return null;
  const host = window as Window & {
    SpeechRecognition?: new () => SpeechEngine;
    webkitSpeechRecognition?: new () => SpeechEngine;
  };
  return host.SpeechRecognition ?? host.webkitSpeechRecognition ?? null;
}

export function VoiceButton({
  testId,
  disabled,
  onTranscript,
  onSubmit,
}: {
  testId: string;
  disabled?: boolean;
  onTranscript: (text: string) => void;
  onSubmit: (text: string) => void;
}) {
  const [supported, setSupported] = useState(true);
  const [listening, setListening] = useState(false);
  const recRef = useRef<SpeechEngine | null>(null);
  const transcriptRef = useRef("");
  const downAt = useRef(0);
  const submitOnEnd = useRef(false);
  const listeningRef = useRef(false);

  useEffect(() => {
    setSupported(Boolean(recognitionCtor()));
  }, []);

  function finish(submit: boolean) {
    const text = transcriptRef.current.trim();
    submitOnEnd.current = false;
    const rec = recRef.current;
    recRef.current = null;
    listeningRef.current = false;
    setListening(false);
    try {
      rec?.stop();
    } catch {
      /* already stopped */
    }
    if (submit && text) onSubmit(text);
  }

  function start() {
    const Ctor = recognitionCtor();
    if (!Ctor || disabled) return;
    try {
      recRef.current?.stop();
    } catch {
      /* a previous session may already be stopped */
    }
    const rec = new Ctor();
    rec.continuous = true;
    rec.interimResults = true;
    rec.lang = "en-US";
    transcriptRef.current = "";
    rec.onresult = (event) => {
      let finalText = "";
      let interim = "";
      for (let index = 0; index < event.results.length; index += 1) {
        const result = event.results[index];
        const piece = result?.[0]?.transcript ?? "";
        if (result?.isFinal) finalText += piece;
        else interim += piece;
      }
      const text = `${finalText}${interim}`.trim();
      transcriptRef.current = text;
      if (text) onTranscript(text);
    };
    rec.onerror = () => {
      submitOnEnd.current = false;
    };
    rec.onend = () => {
      if (recRef.current !== rec) return;
      finish(submitOnEnd.current);
    };
    recRef.current = rec;
    listeningRef.current = true;
    setListening(true);
    try {
      rec.start();
    } catch {
      listeningRef.current = false;
      setListening(false);
      recRef.current = null;
    }
  }

  if (!supported) {
    return (
      <button
        type="button"
        disabled
        title="Voice needs Chrome or Edge"
        data-testid={testId}
        className="inline-flex h-10 items-center gap-1.5 rounded-full border border-dashed border-[#d9d0c3] px-3 text-xs text-muted-foreground"
      >
        <Mic className="size-4" />
        Voice needs Chrome or Edge
      </button>
    );
  }

  return (
    <button
      type="button"
      data-testid={testId}
      data-listening={listening ? "true" : "false"}
      aria-pressed={listening}
      disabled={disabled}
      title={listening ? "Listening. Release or click again to send." : "Hold or click to talk"}
      className={cn(
        "inline-flex h-10 items-center gap-1.5 rounded-full border px-3 text-xs font-medium",
        listening
          ? "mic-live border-[#0f6e62] bg-[#0f6e62] text-white"
          : "border-[#d9d0c3] bg-white text-[#1c1915]",
      )}
      onPointerDown={(event) => {
        if (disabled) return;
        event.preventDefault();
        downAt.current = Date.now();
        if (listeningRef.current) {
          finish(true);
          return;
        }
        submitOnEnd.current = true;
        start();
      }}
      onPointerUp={() => {
        if (!listeningRef.current) return;
        const held = Date.now() - downAt.current >= 350;
        if (held && transcriptRef.current.trim()) finish(true);
      }}
      onPointerCancel={() => {
        if (listeningRef.current) finish(false);
      }}
    >
      <Mic className="size-4" />
      {listening ? "Listening" : "Hold to talk"}
    </button>
  );
}
