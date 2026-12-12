import type { IncomingMessage, ServerResponse } from "node:http";

/** Returns a handler that answers /api/* requests (returns true) and ignores the rest (returns false). */
export declare function createApi(env: Record<string, string | undefined>): ((
  req: IncomingMessage,
  res: ServerResponse,
) => boolean) & {
  /** Answers one /api/* request; resolves when the response is sent (serverless). */
  handle: (req: IncomingMessage, res: ServerResponse) => Promise<void>;
  /** Ends timed-out sessions and deletes login logs past retention. */
  cleanup: () => Promise<{ ended: number; deletedLogs: number }>;
};
