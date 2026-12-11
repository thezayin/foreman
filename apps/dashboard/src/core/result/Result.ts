import { DomainError } from "@/core/errors/DomainError";

export type Result<T> =
  | { readonly ok: true; readonly value: T }
  | { readonly ok: false; readonly error: DomainError };

export function success<T>(value: T): Result<T> {
  return { ok: true, value };
}

export function failure<T>(error: DomainError): Result<T> {
  return { ok: false, error };
}
