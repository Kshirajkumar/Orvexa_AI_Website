const PRIMARY_API_ORIGIN = 'https://api.getorvexa.in';
const FALLBACK_API_ORIGIN = 'https://orvexa-ai-8vbc.onrender.com';
const FALLBACK_HEADER = 'X-API-Fallback';
const API_TIMEOUT_MS = 10_000;
const PRIMARY_RETRY_DELAYS_MS = [1_000, 2_500];
const FALLBACK_RETRY_DELAY_MS = 1_000;
const FALLBACK_MAX_ATTEMPTS = 2;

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
  const primaryAttempts = replaySafe ? PRIMARY_RETRY_DELAYS_MS.length + 1 : 1;
  let fallbackReason = 'network-error';

  for (let attempt = 0; attempt < primaryAttempts; attempt += 1) {
    try {
      const response = await fetchWithTimeout(request, replaySafe);
      if (!replaySafe || !isRetryableStatus(response.status)) return response;
      fallbackReason = `http-${response.status}`;
    } catch (error) {
      if (!replaySafe || request.signal.aborted) throw error;
      fallbackReason = error instanceof ApiRequestTimeoutError ? 'timeout' : 'network-error';
    }

    if (attempt < primaryAttempts - 1) {
      await delay(PRIMARY_RETRY_DELAYS_MS[attempt], request.signal);
    }
  }

  return sendFallback(fallbackSeed, fallbackReason, replaySafe);
}

async function fetchWithTimeout(seed: Request, timeoutEnabled: boolean): Promise<Response> {
  if (!timeoutEnabled) return globalThis.fetch(seed);

  const controller = new AbortController();
  const abortForCaller = () => controller.abort(seed.signal.reason);
  if (seed.signal.aborted) {
    controller.abort(seed.signal.reason);
  } else {
    seed.signal.addEventListener('abort', abortForCaller, { once: true });
  }
  let timedOut = false;
  const timeout = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, API_TIMEOUT_MS);

  try {
    return await globalThis.fetch(new Request(seed.clone(), { signal: controller.signal }));
  } catch (error) {
    if (timedOut && !seed.signal.aborted) throw new ApiRequestTimeoutError();
    throw error;
  } finally {
    clearTimeout(timeout);
    seed.signal.removeEventListener('abort', abortForCaller);
  }
}

async function sendFallback(seed: Request, reason: string, replaySafe: boolean): Promise<Response> {
  const originalUrl = new URL(seed.url);
  const fallbackUrl = new URL(`${originalUrl.pathname}${originalUrl.search}`, FALLBACK_API_ORIGIN);
  const headers = new Headers(seed.headers);
  headers.set(FALLBACK_HEADER, reason);
  const fallbackRequest = new Request(new Request(fallbackUrl, seed), { headers });

  const maxAttempts = replaySafe ? FALLBACK_MAX_ATTEMPTS : 1;
  for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
    try {
      const response = await fetchWithTimeout(fallbackRequest, replaySafe);
      if (!isRetryableStatus(response.status) || attempt === maxAttempts - 1) return response;
    } catch (error) {
      if (seed.signal.aborted || attempt === maxAttempts - 1) throw error;
    }
    await delay(FALLBACK_RETRY_DELAY_MS, seed.signal);
  }

  throw new Error('The API fallback could not be reached.');
}

class ApiRequestTimeoutError extends Error {
  constructor() {
    super('The API request timed out.');
    this.name = 'ApiRequestTimeoutError';
  }
}

function delay(milliseconds: number, signal: AbortSignal): Promise<void> {
  if (signal.aborted) return Promise.reject(signal.reason);

  return new Promise((resolve, reject) => {
    const timeout = setTimeout(() => {
      signal.removeEventListener('abort', abort);
      resolve();
    }, milliseconds);
    const abort = () => {
      clearTimeout(timeout);
      signal.removeEventListener('abort', abort);
      reject(signal.reason);
    };
    signal.addEventListener('abort', abort, { once: true });
  });
}
