export class ErrorBodyDto {
  /** Machine-readable, such as `invalid_request` or `email_taken`. */
  code: string;
  /** A short English explanation for developers. Apps show their own text. */
  message: string;
}

export class ErrorDto {
  error: ErrorBodyDto;
}
