// Background function: Netlify returns 202 to the caller and gives this up to 15 minutes.
import { runPress } from "../lib/press";

export default async (req: Request) => {
  const { id } = (await req.json().catch(() => ({}))) as { id?: string };
  if (!id || !/^[0-9a-f-]{36}$/i.test(id)) return;
  await runPress(id); // only runs editions still in 'queued', so a duplicate or retried call is harmless
};
