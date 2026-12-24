export type FieldErrors = Record<string, string>;

export type ActionFailure = {
  ok: false;
  error: string;
  errors?: FieldErrors;
};

export type ActionSuccess<T extends object = object> = { ok: true } & T;

export type ActionResult<T extends object = object> = ActionSuccess<T> | ActionFailure;

/** `step: "code"` means the password was right and the second factor is asked for. */
export type LoginState = { error?: string; step?: "code" } | null;
