/** An error carrying an HTTP status. The error handler reads `status` and sends it to the client. */
export class HttpError extends Error {
  readonly status: number;
  /** Optional machine-readable reason the app can act on, e.g. INCORRECT_CODE. */
  readonly code: string | undefined;

  constructor(status: number, message: string, code?: string) {
    super(message);
    this.name = 'HttpError';
    this.status = status;
    this.code = code;
  }
}

export const badRequest = (m = 'Bad request') => new HttpError(400, m);
export const unauthorized = (m = 'Unauthorized') => new HttpError(401, m);
export const forbidden = (m = 'Forbidden') => new HttpError(403, m);
export const notFound = (m = 'Not found') => new HttpError(404, m);
export const conflict = (m = 'Conflict') => new HttpError(409, m);
