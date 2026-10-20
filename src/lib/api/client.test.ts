import { describe, expect, it } from 'vitest';
import { unwrap, type ApiError } from '@/lib/api/client';

function makeResult<T>(body: T, ok = true): { data?: unknown; error?: unknown; response: Response } {
  return {
    data: ok ? body : undefined,
    error: ok ? undefined : { error: { code: 'TEST_ERROR', message: 'Something went wrong' } },
    response: new Response(JSON.stringify(body), {
      status: ok ? 200 : 500,
      statusText: ok ? 'OK' : 'Internal Server Error',
    }),
  };
}

describe('unwrap', () => {
  it('returns data when response is ok and has meta', () => {
    const body = { data: { id: '1' }, meta: { requestId: 'req_1' } };
    const result = makeResult(body);
    expect(unwrap<{ id: string }>(result)).toEqual({ id: '1' });
  });

  it('returns data when response is ok without meta (list endpoint)', () => {
    const body = [{ id: '1' }, { id: '2' }];
    const result = makeResult(body);
    expect(unwrap(result)).toEqual([{ id: '1' }, { id: '2' }]);
  });

  it('throws ApiError when response is not ok', () => {
    const result = makeResult(null, false);
    expect(() => unwrap(result)).toThrow();
    try {
      unwrap(result);
    } catch (e) {
      const err = e as ApiError;
      expect(err.status).toBe(500);
      expect(err.code).toBe('TEST_ERROR');
      expect(err.message).toBe('Something went wrong');
    }
  });

  it('throws ApiError with UNKNOWN code when error body is missing', () => {
    const result = {
      data: undefined,
      error: undefined,
      response: new Response(null, { status: 500, statusText: 'Error' }),
    };
    try {
      unwrap(result);
    } catch (e) {
      const err = e as ApiError;
      expect(err.code).toBe('UNKNOWN');
    }
  });
});

describe('ApiError shape', () => {
  it('has status, code, message, and optional requestId', () => {
    const err: ApiError = {
      status: 404,
      code: 'NOT_FOUND',
      message: 'Not found',
      requestId: 'req_123',
    };
    expect(err.status).toBe(404);
    expect(err.code).toBe('NOT_FOUND');
    expect(err.message).toBe('Not found');
    expect(err.requestId).toBe('req_123');
  });
});
