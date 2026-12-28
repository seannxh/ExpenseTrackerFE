/** Shape of the backend's error body: { timestamp, status, error, message, fieldErrors } */
type ApiErrorBody = { message?: string; error?: string; fieldErrors?: Record<string, string> };

const asBody = (err: unknown): { status: number; data: ApiErrorBody; retryAfter?: number } => {
  const res = (err as any)?.response;
  const retry = Number(res?.headers?.['retry-after']);
  return { status: res?.status ?? 0, data: (res?.data ?? {}) as ApiErrorBody, retryAfter: Number.isFinite(retry) ? retry : undefined };
};

/** The text to show a user for a failed request. `message` is the backend's user-facing text. */
export function getApiMessage(err: unknown, fallback = 'Something went wrong. Please try again.'): string {
  const { status, data, retryAfter } = asBody(err);
  if (status === 0) return 'We can’t reach the server. Check your connection and try again.';
  if (status === 429) {
    const wait = retryAfter ? ` Try again in ${retryAfter > 90 ? `${Math.ceil(retryAfter / 60)} minutes` : `${retryAfter} seconds`}.` : ' Please wait a moment and try again.';
    return `${data.message || 'Too many attempts.'}${data.message?.endsWith('.') ? '' : '.'}${wait}`.replace('..', '.');
  }
  if (status >= 500) return 'The server ran into a problem. Please try again shortly.';
  return data.message || fallback;
}

/** Per-field validation messages (status 400), or an empty object. */
export const getFieldErrors = (err: unknown): Record<string, string> => asBody(err).data.fieldErrors ?? {};

export const getStatus = (err: unknown) => asBody(err).status;
