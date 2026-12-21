import { requireIdentity } from "../cursor/identity.js";

export type Viewer = {
  sub: string;
  name: string;
  email: string;
  kind: string;
  simulated: boolean;
  stage: string;
};

const NO_STORE = { "cache-control": "private, no-store" };

export async function requireViewer(request: Request): Promise<Viewer | Response> {
  const identity = await requireIdentity(request);
  if (identity instanceof Response) return identity;
  if (identity.kind === "key") {
    return Response.json(
      { error: "This action is limited to signed-in school staff." },
      { status: 403, headers: NO_STORE },
    );
  }
  return {
    sub: identity.sub,
    name: identity.name || "Staff",
    email: identity.email || "",
    kind: identity.kind,
    simulated: Boolean(identity.simulated),
    stage: identity.stage || "production",
  };
}

export function json(data: unknown, status = 200): Response {
  return Response.json(data, { status, headers: NO_STORE });
}

export function fail(message: string, status = 400): Response {
  return json({ error: message }, status);
}

export async function readJson(request: Request, maxBytes = 1_000_000): Promise<unknown> {
  const length = Number(request.headers.get("content-length") || "0");
  if (length > maxBytes) throw new Error("Request is too large.");
  const text = await request.text();
  if (text.length > maxBytes) throw new Error("Request is too large.");
  if (!text) return {};
  return JSON.parse(text);
}
