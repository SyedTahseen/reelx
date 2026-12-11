async function req(url, opts = {}) {
  const r = await fetch(url, { credentials: "same-origin", ...opts });
  let d = null;
  try { d = await r.json(); } catch { /* empty body */ }
  if (!r.ok) { const e = new Error(d?.error || "Something went wrong"); e.status = r.status; throw e; }
  return d;
}
const send = (method, body) => ({ method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
export const api = {
  me: () => req("/api/me"),
  login: (b) => req("/api/login", send("POST", b)),
  register: (b) => req("/api/register", send("POST", b)),
  logout: () => req("/api/logout", { method: "POST" }),
  posts: () => req("/api/posts"),
  del: (id) => req(`/api/posts/${id}`, { method: "DELETE" }),
  retry: (id) => req(`/api/posts/${id}/retry`, { method: "POST" }),
  disconnect: (p) => req(`/api/disconnect/${p}`, { method: "POST" }),
};
// XMLHttpRequest (not fetch) so we can show upload progress
export function createPost(form, onProgress) {
  return new Promise((resolve, reject) => {
    const x = new XMLHttpRequest();
    x.open("POST", "/api/posts");
    x.upload.onprogress = (e) => e.lengthComputable && onProgress(e.loaded / e.total);
    x.onload = () => {
      let d = {};
      try { d = JSON.parse(x.responseText); } catch { /* ignore */ }
      x.status < 300 ? resolve(d) : reject(new Error(d.error || "Upload failed"));
    };
    x.onerror = () => reject(new Error("Network error. Please try again."));
    x.send(form);
  });
}
