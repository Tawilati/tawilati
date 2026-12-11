import { HttpException } from "./HttpException";

const loginErrors = {
  VALIDATION_ERROR: { status: 400, message: "Invalid login request" },
  INVALID_CREDENTIALS: { status: 401, message: "Invalid credentials" },
  RATE_LIMIT_EXCEEDED: { status: 429, message: "Too many login attempts" },
  INTERNAL_SERVER_ERROR: { status: 500, message: "Internal server error" },
  EMAIL_SERVICE_UNAVAILABLE: { status: 503, message: "Email service unavailable" },
} as const;

export type PlatformLoginErrorCode = keyof typeof loginErrors;

export class PlatformLoginException extends HttpException {
  constructor(public readonly code: PlatformLoginErrorCode) {
    const { status, message } = loginErrors[code];
    super(status, message);
    this.name = "PlatformLoginException";
  }
}
