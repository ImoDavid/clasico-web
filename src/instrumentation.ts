import { serverEnv } from '@/lib/env';

/**
 * Runs once when the server starts, before it accepts a request.
 *
 * Its only job is to force the environment parse so a misconfigured deployment fails
 * loudly at boot (§17) instead of throwing inside a guest's first booking.
 */
export function register(): void {
  serverEnv();
}
