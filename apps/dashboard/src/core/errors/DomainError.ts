export class DomainError extends Error {
  public readonly code: string;
  public readonly detail?: string;

  constructor(code: string, message: string, detail?: string) {
    super(message);
    this.name = "DomainError";
    this.code = code;
    this.detail = detail;
  }
}
