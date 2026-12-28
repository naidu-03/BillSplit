const ERROR_MAP: [string, string][] = [
  ['Invalid login credentials',            'Incorrect email or password. Please try again.'],
  ['duplicate key value violates unique',  'This already exists. Use a different name.'],
  ['Failed to fetch',                      'No internet connection. Check your network and try again.'],
  ['JWT expired',                          'Your session has expired. Please sign in again.'],
  ['Email not confirmed',                  'Please check your email and confirm your account first.'],
];

export function friendlyError(err: unknown): string {
  const raw = err instanceof Error
    ? err.message
    : (typeof err === 'object' && err !== null && 'message' in err && typeof (err as any).message === 'string')
      ? (err as any).message
      : String(err);
  for (const [pattern, friendly] of ERROR_MAP) {
    if (raw.toLowerCase().includes(pattern.toLowerCase())) return friendly;
  }
  return raw.length < 200 ? raw : 'Something went wrong. Please try again.';
}
