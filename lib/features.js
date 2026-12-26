export function isEmailVerificationEnabled() {
  return process.env.EMAIL_VERIFICATION_ENABLED === "true";
}

export function isGoogleEnabled() {
  return Boolean(
    process.env.GOOGLE_CLIENT_ID &&
    process.env.GOOGLE_CLIENT_SECRET &&
    process.env.APP_URL &&
    (process.env.USER_JWT_SECRET || process.env.JWT_SECRET)
  );
}
