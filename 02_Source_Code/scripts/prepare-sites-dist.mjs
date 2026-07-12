import { mkdir, readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";

const root = resolve(process.cwd(), "dist");
const html = await readFile(resolve(root, "index.html"), "utf8");
await mkdir(resolve(root, "server"), { recursive: true });
const source = `const html = ${JSON.stringify(html)};
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = new Set(["image/png", "image/jpeg", "image/webp"]);
const schema = "CREATE TABLE IF NOT EXISTS feedback_reports (id TEXT PRIMARY KEY, created_at TEXT NOT NULL, email TEXT NOT NULL, issue_keys TEXT NOT NULL, description TEXT NOT NULL, context_json TEXT NOT NULL, client_json TEXT NOT NULL, image_key TEXT)";

function json(data, status = 200) { return new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json; charset=utf-8" } }); }
function validEmail(value) { return /^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(value); }

async function saveFeedback(request, env) {
  if (!env.FEEDBACK_DB || !env.FEEDBACK_UPLOADS) return json({ error: "feedback_storage_unavailable" }, 503);
  const form = await request.formData();
  const email = String(form.get("email") || "").trim();
  const issues = String(form.get("issues") || "[]");
  const description = String(form.get("description") || "").trim().slice(0, 2000);
  const context = String(form.get("context") || "{}").slice(0, 4000);
  const client = String(form.get("client") || "{}").slice(0, 4000);
  if (!validEmail(email)) return json({ error: "invalid_email" }, 400);
  let issueList;
  try { issueList = JSON.parse(issues); } catch { return json({ error: "invalid_issues" }, 400); }
  if (!Array.isArray(issueList) || issueList.length < 1 || issueList.length > 8) return json({ error: "invalid_issues" }, 400);
  const image = form.get("image");
  if (image && typeof image !== "string" && (!ALLOWED_IMAGE_TYPES.has(image.type) || image.size > MAX_IMAGE_BYTES)) return json({ error: "invalid_image" }, 400);
  const id = crypto.randomUUID();
  let imageKey = null;
  if (image && typeof image !== "string") { imageKey = ["feedback/", id, image.name ? "-" + image.name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(-80) : ".bin"].join(""); await env.FEEDBACK_UPLOADS.put(imageKey, image.stream(), { httpMetadata: { contentType: image.type } }); }
  await env.FEEDBACK_DB.prepare(schema).run();
  await env.FEEDBACK_DB.prepare("INSERT INTO feedback_reports (id, created_at, email, issue_keys, description, context_json, client_json, image_key) VALUES (?, ?, ?, ?, ?, ?, ?, ?)").bind(id, new Date().toISOString(), email, JSON.stringify(issueList), description, context, client, imageKey).run();
  return json({ ok: true }, 201);
}

export default { async fetch(request, env) { const url = new URL(request.url); if (url.pathname === "/api/feedback" && request.method === "POST") { try { return await saveFeedback(request, env); } catch { return json({ error: "feedback_failed" }, 500); } } return new Response(html, { headers: { "content-type": "text/html; charset=utf-8" } }); } };
`;
await writeFile(resolve(root, "server", "index.js"), source, "utf8");
console.log("Prepared Sites Worker entry: dist/server/index.js");
