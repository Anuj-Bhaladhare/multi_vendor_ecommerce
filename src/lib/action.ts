import { z } from "zod";

import { isAuthError } from "@/lib/auth/errors";

/** Expected business failure (bad state, stock, permissions on a row). Safe to show to the user. */
export class ActionError extends Error {
  readonly code: string;

  constructor(code: string, message: string) {
    super(message);
    this.name = "ActionError";
    this.code = code;
  }
}

export type ActionResult<T> =
  | { ok: true; data: T }
  | { ok: false; code: string; message: string; fieldErrors?: Record<string, string[]> };

/**
 * Runs a server action body and maps known errors to a serialisable result.
 * Unknown errors are logged and returned as a generic message (no internals leak to the client).
 */
export async function runAction<T>(fn: () => Promise<T>): Promise<ActionResult<T>> {
  try {
    return { ok: true, data: await fn() };
  } catch (error) {
    if (error instanceof z.ZodError) {
      const fieldErrors: Record<string, string[]> = {};
      for (const issue of error.issues) {
        const key = issue.path.join(".") || "_";
        (fieldErrors[key] ??= []).push(issue.message);
      }
      return { ok: false, code: "invalid_input", message: "Some fields need attention.", fieldErrors };
    }
    if (error instanceof ActionError) return { ok: false, code: error.code, message: error.message };
    if (isAuthError(error)) return { ok: false, code: error.code, message: error.message };
    console.error(error);
    return { ok: false, code: "unexpected", message: "Something went wrong. Nothing was changed — try again." };
  }
}
