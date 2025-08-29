/**
 * A ServerError represents an error caused by invalid server operation.
 * 
 * The error message should start with a lowercase letter if not otherwise
 *   uppercase.
 */
export class ServerError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ServerError';
  }
}
