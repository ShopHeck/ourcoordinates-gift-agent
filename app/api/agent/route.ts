import { NextResponse } from "next/server";
import { runAgent } from "@/lib/agent/loop";
import { initialState, type AgentState } from "@/lib/agent/state";
import { checkRequest, checkBudget, recordSpend } from "@/lib/guard";

export async function POST(req: Request) {
  const body = await req.json();
  let state: AgentState = body.state ?? initialState;
  const messages = Array.isArray(body.messages) ? body.messages : [];
  const limited = checkRequest(messages, body.text) ??
    (await checkBudget(req.headers.get("x-nf-client-connection-ip") ?? req.headers.get("x-forwarded-for")?.split(",")[0] ?? "unknown"));
  if (limited) return NextResponse.json({ messages, state, text: limited });
  // Customer tapped Confirm on a candidate (R1/R2): only the UI can set this.
  if (body.confirm) {
    const { name, lat, lng } = body.confirm;
    state = { ...state, stage: "CONFIRMED", confirmed: { name, lat: Number(lat), lng: Number(lng) } };
    messages.push({ role: "user", content: `I confirm: ${name} (${lat}, ${lng}).` });
  } else if (body.text) {
    messages.push({ role: "user", content: String(body.text) });
  }
  try {
    const out = await runAgent(messages, state);
    await recordSpend(out.costUsd).catch(() => {});
    const { costUsd, ...rest } = out;
    return NextResponse.json(rest);
  } catch (e: any) {
    console.error(e);
    return NextResponse.json({ error: "The gift helper had a hiccup. Please try again." }, { status: 500 });
  }
}
