import { HealthResponse } from '@memex/shared';
import { api, ApiError } from '@/src/lib/apiClient';

// GET /v1/health is public. A 503 still carries a health body ("degraded"), so read it.
export async function fetchHealth(): Promise<HealthResponse> {
  try {
    return HealthResponse.parse(await api<unknown>('/health', { auth: false }));
  } catch (e) {
    if (e instanceof ApiError) {
      const degraded = HealthResponse.safeParse(e.body);
      if (degraded.success) return degraded.data;
    }
    throw e;
  }
}
