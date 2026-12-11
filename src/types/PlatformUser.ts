export interface PlatformLoginCredentials {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  isVerified: boolean;
  isActive: boolean;
}

export interface VerifiedPlatformUser {
  id: string;
  name: string;
  email: string;
  isVerified: true;
}

export function toVerifiedPlatformUser(
  user: Pick<VerifiedPlatformUser, "id" | "name" | "email">,
): VerifiedPlatformUser {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    isVerified: true,
  };
}
