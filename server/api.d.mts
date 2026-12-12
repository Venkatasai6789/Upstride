import type { IncomingMessage, ServerResponse } from "node:http";

/** Returns a handler that answers /api/* requests (returns true) and ignores the rest (returns false). */
export declare function createApi(
  env: Record<string, string | undefined>,
): (req: IncomingMessage, res: ServerResponse) => boolean;
