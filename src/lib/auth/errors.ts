export type AuthErrorCode = "unauthenticated" | "forbidden";

/** Thrown by session/scope helpers. Pages map it to a redirect (unauthenticated) or a 403/notFound (forbidden). */
export class AuthError extends Error {
  readonly code: AuthErrorCode;

  constructor(code: AuthErrorCode, message: string) {
    super(message);
    this.name = "AuthError";
    this.code = code;
  }
}

export function isAuthError(error: unknown): error is AuthError {
  return error instanceof AuthError;
}
