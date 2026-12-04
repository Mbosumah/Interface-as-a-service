import { createCipheriv, createDecipheriv, randomBytes, scryptSync } from "crypto";

import { createSeed } from "@/lib/seed";
import type { AppState } from "@/lib/types";

const SALT = "interface-as-a-service";

function key(): Buffer {
  const secret = process.env.STATE_SECRET || "demo-only-state-secret-change-me";
  return scryptSync(secret, SALT, 32);
}

export function sealState(state: AppState): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key(), iv);
  const encrypted = Buffer.concat([
    cipher.update(JSON.stringify(state), "utf8"),
    cipher.final(),
  ]);
  const tag = cipher.getAuthTag();
  return Buffer.concat([iv, tag, encrypted]).toString("base64url");
}

export function openState(token: string): AppState {
  const buf = Buffer.from(token, "base64url");
  if (buf.length < 29) throw new Error("State token is too short.");
  const iv = buf.subarray(0, 12);
  const tag = buf.subarray(12, 28);
  const encrypted = buf.subarray(28);
  const decipher = createDecipheriv("aes-256-gcm", key(), iv);
  decipher.setAuthTag(tag);
  const json = Buffer.concat([decipher.update(encrypted), decipher.final()]).toString("utf8");
  const parsed = JSON.parse(json) as AppState;
  if (!parsed || typeof parsed !== "object" || !parsed.deal || !Array.isArray(parsed.approvals)) {
    throw new Error("State token did not contain a desk.");
  }
  return parsed;
}

export function freshState(): AppState {
  return createSeed();
}
