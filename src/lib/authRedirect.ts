/** Where to send someone after sign-in. Only paths inside this site are allowed. */
export function safeRedirectPath(value: string | null | undefined, fallback = '/'): string {
  if (!value || !value.startsWith('/') || value.startsWith('//') || value.includes('\\') || value.startsWith('/auth')) return fallback;
  return value;
}

/** Sign-in page link that brings the visitor back to `path` afterwards. */
export function signInPath(path: string): string {
  return `/auth?redirect=${encodeURIComponent(path)}`;
}
