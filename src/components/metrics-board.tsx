"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { buttonVariants } from "@/components/ui/button";
import type { DeskView } from "@/lib/desk-types";

export function MetricsBoard() {
  const [view, setView] = useState<DeskView | null>(null);
  const [rating, setRating] = useState(0);

  useEffect(() => {
    const token = sessionStorage.getItem("iaas-token");
    const user = sessionStorage.getItem("iaas-user") || "user-sam";
    void fetch("/api/session", { headers: { "x-demo-user": user, ...(token ? { "x-state-token": token } : {}) } })
      .then((response) => response.json())
      .then((data: { view?: DeskView; token?: string }) => {
        if (data.token) sessionStorage.setItem("iaas-token", data.token);
        if (data.view) setView(data.view);
      });
  }, []);

  const runs = view?.metrics ?? [];
  const modes = ["visual", "chat"] as const;
  const csv = [
    "runId,mode,userId,inputSource,startedAt,completedAt,edits,approvals,escalations,rejections,confidence",
    ...runs.map((run) =>
      [run.runId, run.mode, run.userId, run.inputSource ?? "typed", run.startedAt, run.completedAt ?? "", run.edits, run.approvals, run.escalations, run.rejections, run.confidence ?? ""].join(","),
    ),
  ].join("\n");

  return (
    <main className="mx-auto max-w-[1440px] px-5 py-8">
      <div className="flex items-end justify-between gap-4">
        <div>
          <p className="text-[11px] tracking-[0.16em] text-muted-foreground uppercase">Session evidence</p>
          <h1 className="font-display text-4xl">Chat vs. Visual</h1>
        </div>
        <Link href="/" className={buttonVariants({ variant: "outline" })}>Back to the desk</Link>
      </div>
      <table className="mt-6 w-full text-left text-sm">
        <thead className="text-[11px] tracking-[0.12em] text-muted-foreground uppercase">
          <tr>
            <th className="py-2">Mode</th>
            <th>Runs</th>
            <th>Input</th>
            <th>Approvals</th>
            <th>Escalations</th>
            <th>Rejections</th>
            <th>Edits</th>
            <th>Completed</th>
          </tr>
        </thead>
        <tbody>
          {modes.map((mode) => {
            const rows = runs.filter((run) => run.mode === mode);
            const sum = (key: "approvals" | "escalations" | "rejections" | "edits") => rows.reduce((total, run) => total + run[key], 0);
            return (
              <tr key={mode} className="border-t border-border">
                <td className="py-3 capitalize">{mode}</td>
                <td>{rows.length}</td>
                <td>{rows.map((run) => (run.inputSource === "voice" ? "Voice" : "Typed")).join(", ") || "—"}</td>
                <td>{sum("approvals")}</td>
                <td>{sum("escalations")}</td>
                <td>{sum("rejections")}</td>
                <td>{sum("edits")}</td>
                <td>{rows.filter((run) => run.completedAt).length}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <a
        className="mt-4 inline-block text-sm underline"
        href={`data:text/csv;charset=utf-8,${encodeURIComponent(csv)}`}
        download="iaas-runs.csv"
      >
        Export CSV
      </a>
      <form
        className="mt-8 rounded-3xl bg-card p-4 ring-1 ring-foreground/10"
        onSubmit={(event) => {
          event.preventDefault();
          const token = sessionStorage.getItem("iaas-token");
          const user = sessionStorage.getItem("iaas-user") || "user-sam";
          void fetch("/api/metrics/confidence", {
            method: "POST",
            headers: { "content-type": "application/json", "x-demo-user": user, ...(token ? { "x-state-token": token } : {}) },
            body: JSON.stringify({ rating }),
          });
        }}
      >
        <p className="text-sm">Optional confidence, 1 to 5, after this session.</p>
        <div className="mt-2 flex gap-2">
          {[1, 2, 3, 4, 5].map((score) => (
            <button key={score} type="button" className={score === rating ? "rounded-full bg-[#1c1915] px-3 py-1 text-sm text-white" : "rounded-full bg-[#f6f1e8] px-3 py-1 text-sm"} onClick={() => setRating(score)}>
              {score}
            </button>
          ))}
          <button type="submit" className="text-sm underline">Save</button>
        </div>
      </form>
    </main>
  );
}
