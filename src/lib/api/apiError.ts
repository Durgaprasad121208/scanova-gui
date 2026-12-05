export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export async function toApiError(res: Response): Promise<ApiError> {
  let code = 'ERROR';
  let message = `Request failed (${res.status})`;
  try {
    const data = await res.json();
    code = data.code ?? code;
    message = data.message ?? message;
  } catch {
    /* body was not JSON */
  }
  return new ApiError(res.status, code, message);
}

export function errorMessage(e: unknown, fallback = 'Something went wrong'): string {
  if (e instanceof ApiError) return e.message;
  if (e instanceof Error) return e.message;
  return fallback;
}
