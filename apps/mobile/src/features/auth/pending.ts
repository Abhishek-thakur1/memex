/**
 * The address a code was just sent to. Kept in memory, not in the route, so an email never ends
 * up in a link or a log.
 */
let pending: { email: string; resendIn: number } | null = null;

export const pendingLogin = {
  get: () => pending,
  set: (next: typeof pending) => {
    pending = next;
  },
};
