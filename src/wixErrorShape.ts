export type WixErrorReading = {
  hasResponse: boolean;
  status?: number;
  code?: string;
  matchType?: string;
};

type WixShapedError = Error & {
  status?: number;
  details?: { applicationError?: { code?: string; description?: string; data?: { matchType?: unknown } } };
  runtimeError?: unknown;
  response?: { status?: number };
};

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

export function readWixError(error: unknown): WixErrorReading {
  if (!isObject(error)) {
    return { hasResponse: false };
  }
  const shaped = error as unknown as WixShapedError;
  const status = typeof shaped.status === 'number' ? shaped.status : shaped.response?.status;
  const code = shaped.details?.applicationError?.code;
  const matchType = shaped.details?.applicationError?.data?.matchType;
  return {
    hasResponse: typeof status === 'number',
    status,
    code: typeof code === 'string' ? code : undefined,
    matchType: typeof matchType === 'string' ? matchType : undefined,
  };
}

export function isNoResponseError(error: unknown): boolean {
  return isObject(error) && 'runtimeError' in error && readWixError(error).status === undefined;
}

export function createWixShapedError(
  status: number,
  code: string,
  description = code,
  data?: { matchType?: string },
): WixShapedError {
  const error: WixShapedError = new Error(description);
  error.status = status;
  error.details = { applicationError: { code, description, data } };
  return error;
}

export function createNoResponseError(description = 'fetch failed'): WixShapedError {
  const error: WixShapedError = new Error(description);
  error.runtimeError = new TypeError(description);
  return error;
}
