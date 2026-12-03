const PRIMARY_API_ORIGIN = 'https://api.getorvexa.in';
const FALLBACK_API_ORIGIN = 'https://orvexa-ai-8vbc.onrender.com';
const FALLBACK_HEADER = 'X-API-Fallback';
const API_TIMEOUT_MS = 15_000;

type ApiFetchOptions = {
  allowReplay?: boolean;
};

function isRetryableStatus(status: number) {
  return status === 502 || status === 503 || status === 504;
}

export async function apiFetch(
  path: string,
  init?: RequestInit,
  options: ApiFetchOptions = {},
): Promise<Response> {
  const primaryUrl = new URL(path, PRIMARY_API_ORIGIN);
  if (primaryUrl.origin !== PRIMARY_API_ORIGIN) {
    throw new Error('API requests must use a relative path.');
  }

  const request = new Request(primaryUrl, init);
  const method = request.method.toUpperCase();
  const replaySafe = ['GET', 'HEAD', 'OPTIONS'].includes(method) || options.allowReplay === true;
  const fallbackSeed = request.clone();
  const callerSignal = request.signal;
  const controller = new AbortController();
  let timedOut = false;
  const abortForCaller = () => controller.abort(callerSignal.reason);
  if (callerSignal.aborted) {
    controller.abort(callerSignal.reason);
  } else {
    callerSignal.addEventListener('abort', abortForCaller, { once: true });
  }
  const timeout = replaySafe
    ? setTimeout(() => {
        timedOut = true;
        controller.abort();
      }, API_TIMEOUT_MS)
    : undefined;

  let response: Response;
  try {
    response = await globalThis.fetch(new Request(request, { signal: controller.signal }));
  } catch (error) {
    if (!replaySafe || callerSignal.aborted) throw error;
    return sendFallback(fallbackSeed, timedOut ? 'timeout' : 'network-error');
  } finally {
    if (timeout !== undefined) clearTimeout(timeout);
    callerSignal.removeEventListener('abort', abortForCaller);
  }

  if (!replaySafe || !isRetryableStatus(response.status)) return response;
  return sendFallback(fallbackSeed, `http-${response.status}`);
}

function sendFallback(seed: Request, reason: string): Promise<Response> {
  const originalUrl = new URL(seed.url);
  const fallbackUrl = new URL(`${originalUrl.pathname}${originalUrl.search}`, FALLBACK_API_ORIGIN);
  const fallbackRequest = new Request(fallbackUrl, seed);
  const headers = new Headers(fallbackRequest.headers);
  headers.set(FALLBACK_HEADER, reason);
  return globalThis.fetch(new Request(fallbackRequest, { headers }));
}
