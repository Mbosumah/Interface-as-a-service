"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import type { ToolTrace } from "@/lib/types";

export type ChatMessage = {
  id: string;
  role: "user" | "assistant";
  text: string;
  trace?: ToolTrace[];
};

const SUGGESTIONS = [
  "Request 12% on Acme Logistics",
  "What is my discount authority?",
  "Show me margin and unit cost",
  "Approve the discount and update the CRM",
];

export function ChatPanel({
  messages,
  busy,
  onSend,
}: {
  messages: ChatMessage[];
  busy: boolean;
  onSend: (message: string) => void;
}) {
  const [draft, setDraft] = useState("");
  return (
    <section className="flex min-h-[70vh] flex-col rounded-3xl bg-card ring-1 ring-foreground/10" aria-label="Chat">
      <div className="border-b border-border px-4 py-3">
        <h2 className="font-display text-2xl tracking-tight">Chat</h2>
        <p className="text-sm text-muted-foreground">
          Same backend as the visual desk. Approval is still a button, not a sentence.
        </p>
      </div>
      <div className="flex flex-1 flex-col gap-3 overflow-y-auto px-4 py-4">
        {messages.length === 0 && (
          <div className="rounded-2xl bg-[#f6f1e8] p-4">
            <p className="text-sm">
              Ask about Acme Logistics. The scripted agent calls the real tools for this role. Try the last suggestion if you want to see a refusal.
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              {SUGGESTIONS.map((suggestion) => (
                <Button
                  key={suggestion}
                  variant="outline"
                  size="sm"
                  disabled={busy}
                  onClick={() => onSend(suggestion)}
                >
                  {suggestion}
                </Button>
              ))}
            </div>
          </div>
        )}
        {messages.map((message) => (
          <div key={message.id} className={message.role === "user" ? "ml-8" : "mr-8"}>
            <p className="text-[11px] tracking-[0.14em] text-muted-foreground uppercase">
              {message.role === "user" ? "You" : "Layer"}
            </p>
            <div
              className={
                message.role === "user"
                  ? "mt-1 rounded-2xl bg-[#1c1915] px-3 py-2 text-sm text-[#f6f1e8]"
                  : "mt-1 rounded-2xl bg-[#f6f1e8] px-3 py-2 text-sm leading-relaxed"
              }
            >
              {message.text}
            </div>
            {message.trace && message.trace.length > 0 && (
              <ul className="mt-2 space-y-1">
                {message.trace.map((item, index) => (
                  <li key={`${message.id}-${index}`} className="font-mono text-[11px] text-muted-foreground">
                    {item.ok ? "allowed" : "denied"} · {item.tool} — {item.summary}
                  </li>
                ))}
              </ul>
            )}
          </div>
        ))}
      </div>
      <form
        className="border-t border-border p-3"
        onSubmit={(event) => {
          event.preventDefault();
          const text = draft.trim();
          if (!text || busy) return;
          setDraft("");
          onSend(text);
        }}
      >
        <Textarea
          aria-label="Message the layer"
          placeholder="Ask for the 12% discount, or ask it to approve one."
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
        />
        <div className="mt-2 flex justify-end">
          <Button type="submit" disabled={busy || !draft.trim()}>
            Send
          </Button>
        </div>
      </form>
    </section>
  );
}
