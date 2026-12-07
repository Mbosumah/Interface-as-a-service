import { findUser, presentDesk } from "@/lib/present";
import { freshState, openState, sealState } from "@/lib/token";
import type { DeskState, User } from "@/lib/domain";

export function loadSession(request: Request, reset = false): { state: DeskState; user: User; token: string } | { error: string; status: number } {
  const requested = request.headers.get("x-demo-user") || "user-sam";
  let state: DeskState;
  if (reset) {
    state = freshState();
  } else {
    const token = request.headers.get("x-state-token");
    if (!token) state = freshState();
    else {
      try {
        state = openState(token);
      } catch {
        return { error: "The desk state could not be read. Reset the demo.", status: 400 };
      }
    }
  }
  const user = findUser(state, requested);
  if (!user) return { error: "Unknown demo user.", status: 400 };
  return { state, user, token: sealState(state) };
}

export function jsonDesk(state: DeskState, user: User, extra: Record<string, unknown> = {}, status = 200) {
  const token = sealState(state);
  return Response.json(
    { ok: status < 400, token, view: presentDesk(state, user), ...extra },
    { status, headers: { "x-state-token": token } },
  );
}
