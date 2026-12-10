// Store-mode spend guard: keeps the public widget on ourcoordinates.com inside a monthly budget.
// Usage is kept in Netlify Blobs so every function instance shares one counter.
import { getStore } from "@netlify/blobs";

export const LIMITS = {
  monthlyBudgetUsd: Number(process.env.MONTHLY_BUDGET_USD ?? 25),
  maxTextChars: 400,
  maxUserTurns: 14, // per conversation
  maxHistoryChars: 60_000, // client-sent history can't balloon token use
  maxRequestsPerIpPerDay: 60,
  inputUsdPerMTok: Number(process.env.INPUT_USD_PER_MTOK ?? 3),
  outputUsdPerMTok: Number(process.env.OUTPUT_USD_PER_MTOK ?? 15),
};

const mem = new Map<string, number>();
// Never let the usage store stall a shopper's chat: give it 1.5 s, then fall back to memory.
const within = <T,>(p: Promise<T>, ms = 1500) =>
  Promise.race([p, new Promise<never>((_, rej) => setTimeout(() => rej(new Error("blobs timeout")), ms))]);
async function kv() {
  try {
    const s = getStore("gift-agent-usage");
    return {
      get: async (k: string) => { try { return Number((await within(s.get(k))) ?? 0); } catch { return mem.get(k) ?? 0; } },
      set: async (k: string, v: number) => { mem.set(k, v); try { await within(s.set(k, String(v))); } catch {} },
    };
  } catch {
    return { get: async (k: string) => mem.get(k) ?? 0, set: async (k: string, v: number) => { mem.set(k, v); } };
  }
}

const month = () => new Date().toISOString().slice(0, 7);
const day = () => new Date().toISOString().slice(0, 10);

export function costOf(usage: { input_tokens?: number; output_tokens?: number } | undefined) {
  if (!usage) return 0;
  return ((usage.input_tokens ?? 0) * LIMITS.inputUsdPerMTok + (usage.output_tokens ?? 0) * LIMITS.outputUsdPerMTok) / 1e6;
}

export function checkRequest(messages: any[], text?: string): string | null {
  if (text && text.length > LIMITS.maxTextChars) return `Please keep messages under ${LIMITS.maxTextChars} characters.`;
  const userTurns = messages.filter((m) => m.role === "user" && typeof m.content === "string").length;
  if (userTurns >= LIMITS.maxUserTurns) return "We've covered a lot! Pick a piece above, or refresh to start a new search.";
  if (JSON.stringify(messages).length > LIMITS.maxHistoryChars) return "This chat got long. Refresh to start a new search.";
  return null;
}

export async function checkBudget(ip: string): Promise<string | null> {
  const s = await kv();
  if ((await s.get(`spend-${month()}`)) >= LIMITS.monthlyBudgetUsd)
    return "Our gift helper is resting for now. You can still shop every piece on ourcoordinates.com.";
  const ipKey = `ip-${day()}-${ip}`;
  const n = await s.get(ipKey);
  if (n >= LIMITS.maxRequestsPerIpPerDay) return "You've hit today's limit for the gift helper. Please come back tomorrow.";
  await s.set(ipKey, n + 1);
  return null;
}

export async function recordSpend(usd: number) {
  if (!usd) return;
  const s = await kv();
  const k = `spend-${month()}`;
  await s.set(k, (await s.get(k)) + usd);
}
