const base = "http://localhost:3000";
const jar = new Map();

function storeCookies(res) {
  const raw = res.headers.getSetCookie?.() || [];
  for (const c of raw) {
    const [pair] = c.split(";");
    const i = pair.indexOf("=");
    jar.set(pair.slice(0, i), pair.slice(i + 1));
  }
}

function cookieHeader() {
  return [...jar.entries()].map(([k, v]) => `${k}=${v}`).join("; ");
}

async function api(path, opts = {}) {
  const headers = { ...(opts.headers || {}) };
  if (jar.size) headers.cookie = cookieHeader();
  const res = await fetch(base + path, { ...opts, headers, redirect: "manual" });
  storeCookies(res);
  const ct = res.headers.get("content-type") || "";
  let body = null;
  if (ct.includes("json")) body = await res.json();
  return { res, body, location: res.headers.get("location") };
}

function assert(cond, msg) {
  if (!cond) throw new Error(msg);
}

const login = await api("/api/auth/login", {
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify({ password: "sow-central" }),
});
assert(login.res.status === 200, `login ${login.res.status}`);
console.log("login ok");

const client = await api("/api/clients", {
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify({ name: "Acme Dynamic Co", website: "acme.example" }),
});
assert(client.res.status === 201, `client ${client.res.status}`);
console.log("client", client.body.id);

const contact = await api(`/api/clients/${client.body.id}/contacts`, {
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify({ name: "Jane Doe", email: "jane@acme.example", role: "PM" }),
});
assert(contact.res.status === 201, `contact ${contact.res.status}`);
console.log("contact", contact.body.id);

const proj = await api("/api/projects", {
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify({
    name: "Dynamic Project",
    description: "full stack",
    clientId: client.body.id,
    tags: ["pilot", "q1"],
  }),
});
assert(proj.res.status === 201, `project ${proj.res.status}`);
console.log("project", proj.body.id);

const sow = await api(`/api/projects/${proj.body.id}/sows`, {
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify({ name: "SOW Alpha", status: "Draft", version: "1.0" }),
});
assert(sow.res.status === 201, `sow ${sow.res.status}`);
console.log("sow", sow.body.id);

const patch = await api(`/api/sows/${sow.body.id}`, {
  method: "PATCH",
  headers: { "content-type": "application/json" },
  body: JSON.stringify({
    description: "Full SOW",
    value: "50000",
    tags: ["phase-1"],
    customFields: [{ label: "PO Number", value: "PO-99" }],
  }),
});
assert(patch.res.status === 200, `sow patch ${patch.res.status}`);
assert((patch.body.customFields || []).length >= 1, "custom fields missing");
console.log("sow patch ok", patch.body.customFields.length, "fields");

const ms = await api(`/api/sows/${sow.body.id}/milestones`, {
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify({ title: "Kickoff", dueDate: "2026-12-01", status: "Pending" }),
});
assert(ms.res.status === 201, `milestone ${ms.res.status}`);
console.log("milestone", ms.body.id);

const del = await api(`/api/sows/${sow.body.id}/deliverables`, {
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify({ title: "Design pack", status: "Pending" }),
});
assert(del.res.status === 201, `deliverable ${del.res.status}`);
console.log("deliverable", del.body.id);

const fd = new FormData();
fd.append("file", new Blob(["dynamic sow file content"], { type: "text/plain" }), "alpha.txt");
fd.append("label", "Primary");
const headers = {};
if (jar.size) headers.cookie = cookieHeader();
const upRes = await fetch(`${base}/api/sows/${sow.body.id}/documents`, {
  method: "POST",
  headers,
  body: fd,
});
const upBody = await upRes.json();
assert(upRes.status === 201, `document ${upRes.status} ${JSON.stringify(upBody)}`);
console.log("document", upBody.id);

const file = await api(`/api/documents/${upBody.id}/file`);
assert(file.res.status >= 300 && file.res.status < 400, `file ${file.res.status}`);
const remote = await fetch(file.location);
const text = await remote.text();
assert(remote.status === 200 && text.includes("dynamic sow"), "signed url content mismatch");
console.log("file view ok");

const act = await api(`/api/activity?entityType=sow&entityId=${sow.body.id}`);
assert(act.res.status === 200 && act.body.length > 0, "activity empty");
console.log("activity", act.body.length);

const home = await fetch(`${base}/`, { headers: { cookie: cookieHeader() } });
const html = await home.text();
assert(home.status === 200, `home ${home.status}`);
assert(/Updated(?:<!-- -->|\s)+\d{4}-\d{2}-\d{2}/.test(html), "expected ISO dates on home");
assert(!/\d{1,2}\/\d{1,2}\/\d{4}/.test(html), "locale dates still present");
console.log("home hydration date format ok");

const tags = await api("/api/tags");
assert(tags.res.status === 200 && tags.body.length > 0, "tags missing");
console.log("tags", tags.body.length);

console.log("ALL CHECKS PASSED");
