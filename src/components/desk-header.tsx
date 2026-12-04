"use client";

import Link from "next/link";

import { Mark } from "@/components/mark";
import { Button, buttonVariants } from "@/components/ui/button";
import { ACTORS, ROLES } from "@/lib/policy";
import type { DeskView, Role } from "@/lib/types";
import { cn } from "@/lib/utils";

export function DeskHeader({
  role,
  view,
  mode,
  onRole,
  onMode,
  onReset,
  busy,
}: {
  role: Role;
  view: DeskView | null;
  mode?: "visual" | "chat";
  onRole?: (role: Role) => void;
  onMode?: (mode: "visual" | "chat") => void;
  onReset?: () => void;
  busy?: boolean;
}) {
  const runtime = view?.runtime;
  const badge = !runtime
    ? "Demo"
    : runtime.mode === "scripted"
      ? "Scripted demo"
      : runtime.hasKey
        ? `Live · ${runtime.model.split("/").at(-1)}`
        : "Live · missing API key";

  return (
    <header className="border-b border-[#2a261f] bg-[#1c1915] text-[#f6f1e8]">
      <div className="mx-auto flex max-w-[1440px] flex-wrap items-center gap-x-4 gap-y-3 px-4 py-3 lg:px-6">
        <Link href="/" className="flex items-center gap-3">
          <Mark />
          <span>
            <span className="font-display block text-[1.35rem] leading-none tracking-tight">
              Interface
            </span>
            <span className="mt-1 block text-[10px] tracking-[0.22em] text-[#cfc4b4] uppercase">
              as a service
            </span>
          </span>
        </Link>

        <div
          role="radiogroup"
          aria-label="Signed-in role"
          className="flex w-full gap-1 overflow-x-auto rounded-full bg-white/8 p-1 sm:w-auto"
        >
          {ROLES.map((item) => {
            const actor = ACTORS[item];
            const active = item === role;
            const short =
              item === "rep" ? "Rep" : item === "manager" ? "Manager" : "Finance";
            return (
              <button
                key={item}
                type="button"
                role="radio"
                aria-checked={active}
                disabled={!onRole || busy}
                onClick={() => onRole?.(item)}
                className={cn(
                  "min-w-0 flex-1 rounded-full px-3 py-1.5 text-left transition sm:min-w-[8.5rem] sm:flex-none",
                  active ? "bg-[#f4efe6] text-[#1c1915]" : "text-[#f6f1e8]/80 hover:bg-white/10",
                )}
              >
                <span className="block text-sm leading-tight font-medium">
                  <span className="sm:hidden">{actor.name.split(" ")[0]}</span>
                  <span className="hidden sm:inline">{actor.name}</span>
                </span>
                <span className="block text-[10px] tracking-[0.14em] uppercase opacity-70">
                  <span className="sm:hidden">{short}</span>
                  <span className="hidden sm:inline">{actor.title}</span>
                </span>
              </button>
            );
          })}
        </div>

        <div className="ml-auto flex flex-wrap items-center gap-2">
          <span className="rounded-full border border-white/15 px-2.5 py-1 text-[11px] tracking-wide text-[#e7dccb]">
            {badge}
          </span>
          {onMode && (
            <div className="flex rounded-full bg-white/8 p-1" role="tablist" aria-label="Mode">
              {(["visual", "chat"] as const).map((item) => (
                <button
                  key={item}
                  type="button"
                  role="tab"
                  aria-selected={mode === item}
                  onClick={() => onMode(item)}
                  className={cn(
                    "rounded-full px-3 py-1 text-sm capitalize",
                    mode === item ? "bg-[#f4efe6] text-[#1c1915]" : "text-[#f6f1e8]/80",
                  )}
                >
                  {item}
                </button>
              ))}
            </div>
          )}
          <Link
            href="/metrics"
            className={buttonVariants({
              variant: "outline",
              size: "sm",
              className:
                "border-white/20 bg-transparent text-[#f6f1e8] hover:bg-white/10 hover:text-white",
            })}
          >
            Metrics
          </Link>
          {onReset && (
            <Button
              variant="outline"
              size="sm"
              className="border-white/20 bg-transparent text-[#f6f1e8] hover:bg-white/10 hover:text-white"
              onClick={onReset}
              disabled={busy}
            >
              Reset demo
            </Button>
          )}
        </div>
      </div>
    </header>
  );
}
