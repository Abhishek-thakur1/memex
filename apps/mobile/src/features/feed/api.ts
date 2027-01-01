import { FollowResponse } from '@memex/shared';
import { respond } from '@/mocks/respond';

// MOCK(brick-7) PUT or DELETE /users/:username/follow. Nothing shows a follow button until then.
export const setFollow = (_username: string, following: boolean) =>
  respond(FollowResponse, () => ({ following }));
