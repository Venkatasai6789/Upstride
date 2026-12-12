// Vercel function: every /api/* request comes here (see vercel.json) and is answered by the same server code
// as `npm start` (server/api.mjs). Settings come from Vercel's environment variables.
import { createApi } from "../server/api.mjs";

const api = createApi(process.env);

export default async function handler(req, res) {
  // vercel.json rewrites /api/<path> to /api/index?__path=<path>: put the original path back.
  const url = new URL(req.url || "/", "http://local");
  const original = url.searchParams.get("__path");
  if (original !== null) {
    url.searchParams.delete("__path");
    req.url = `/api/${original}${url.search}`;
  }
  await api.handle(req, res);
}
