import type { PlatformLoginErrorCode } from "@/utils/exceptions/http/PlatformLoginException";
import type { VerifiedPlatformUser } from "./PlatformUser";

export type PlatformLoginResult =
  | {
      status: "AUTHENTICATED";
      user: VerifiedPlatformUser;
      accessToken: string;
      accessExpiresAt: number;
      refreshToken: string;
      refreshExpiresAt: number;
    }
  | {
      status: "VERIFICATION_REQUIRED";
      verificationToken: string;
      verificationExpiresAt: number;
    };

export type PlatformLoginSuccessResponse =
  | {
      success: true;
      data: { status: "AUTHENTICATED"; user: VerifiedPlatformUser };
      message: "Login successful";
    }
  | {
      success: true;
      data: { status: "VERIFICATION_REQUIRED"; expiresIn: 300 };
      message: "Verification code sent";
    };

export interface PlatformLoginErrorResponse {
  success: false;
  error: { code: PlatformLoginErrorCode; message: string };
}
