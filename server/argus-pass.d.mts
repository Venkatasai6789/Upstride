import type { IncomingMessage, ServerResponse } from "node:http";

export declare const ARGUS_PASS_PATH: string;
export declare function phoneId(req: IncomingMessage, res: ServerResponse): string;
export declare function makeArgusPass(
  secret: string,
  reg: string,
  device: string,
  opts?: { event?: number; session?: number },
): string;
export declare function argusPassHandler(
  env: Record<string, string | undefined>,
): (req: IncomingMessage, res: ServerResponse) => void;
