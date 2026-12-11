interface PlatformTokenClaims {
  sub: string;
  jti: string;
  iss: "multinent";
  iat: number;
  exp: number;
}

export interface PlatformAccessClaims extends PlatformTokenClaims {
  aud: "platform-access";
  purpose: "access";
  sessionFingerprint: string;
}

export interface PlatformRefreshClaims extends PlatformTokenClaims {
  aud: "platform-refresh";
  purpose: "refresh";
}
