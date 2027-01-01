import { ActivityList } from '@memex/shared';
import { respond } from '@/mocks/respond';

// MOCK(brick-7) GET /activity
export const fetchActivity = () => respond(ActivityList, () => []);
