async function req(url, opts = {}) {
  const r = await fetch(url, { credentials: "same-origin", ...opts });
  let d = null;
  try {
    d = await r.json();
  } catch {
    /* empty body */
  }
  if (!r.ok) {
    const e = new Error(d?.error || "Something went wrong");
    e.status = r.status;
    throw e;
  }
  return d;
}

const send = (method, body) => ({
  method,
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(body),
});

export const api = {
  me: () => req("/api/me"),
  refreshAccounts: () => req("/api/accounts/refresh", { method: "POST" }),
  selectYoutubeChannel: (channel_id) => req("/api/accounts/youtube/select", send("POST", { channel_id })),
  removeYoutubeChannel: (channel_id) => req(`/api/accounts/youtube/${encodeURIComponent(channel_id)}`, { method: "DELETE" }),
  selectFacebookPage: (page_id) => req("/api/accounts/facebook/select", send("POST", { page_id })),
  login: (b) => req("/api/login", send("POST", b)),
  register: (b) => req("/api/register", send("POST", b)),
  logout: () => req("/api/logout", { method: "POST" }),
  posts: () => req("/api/posts"),
  updatePost: (id, b) => req(`/api/posts/${id}`, send("PATCH", b)),
  del: (id) => req(`/api/posts/${id}`, { method: "DELETE" }),
  retry: (id) => req(`/api/posts/${id}/retry`, { method: "POST" }),
  disconnect: (p) => req(`/api/disconnect/${p}`, { method: "POST" }),
  driveFiles: (q = "", pageToken = "") => {
    const p = new URLSearchParams();
    if (q) p.set("q", q);
    if (pageToken) p.set("page_token", pageToken);
    const qs = p.toString();
    return req(`/api/drive/files${qs ? `?${qs}` : ""}`);
  },
  adminMe: () => req("/api/admin/me"),
  adminLogin: (b) => req("/api/admin/login", send("POST", b)),
  adminLogout: () => req("/api/admin/logout", { method: "POST" }),
  adminOverview: () => req("/api/admin/overview"),
  adminCreateUser: (b) => req("/api/admin/users", send("POST", b)),
  adminUpdateUser: (id, b) => req(`/api/admin/users/${id}`, send("PATCH", b)),
  adminDeleteUser: (id) => req(`/api/admin/users/${id}`, { method: "DELETE" }),
  adminDisconnectUser: (id, platform) => req(`/api/admin/users/${id}/disconnect/${platform}`, { method: "POST" }),
  adminDeletePost: (id) => req(`/api/admin/posts/${id}`, { method: "DELETE" }),
  adminRetryPost: (id) => req(`/api/admin/posts/${id}/retry`, { method: "POST" }),
};

function sendForm(method, url, form, onProgress) {
  return new Promise((resolve, reject) => {
    const x = new XMLHttpRequest();
    x.open(method, url);
    x.withCredentials = true;
    x.upload.onprogress = (e) => {
      if (e.lengthComputable && onProgress) onProgress(e.loaded / e.total);
    };
    x.onload = () => {
      let d = {};
      try {
        d = JSON.parse(x.responseText);
      } catch {
        /* ignore */
      }
      x.status < 300 ? resolve(d) : reject(new Error(d.error || "Upload failed"));
    };
    x.onerror = () => reject(new Error("Network error. Please try again."));
    x.send(form);
  });
}

// XMLHttpRequest (not fetch) so we can show upload progress
export function createPost(form, onProgress) {
  return sendForm("POST", "/api/posts", form, onProgress);
}

export function updatePostForm(id, form, onProgress) {
  return sendForm("PATCH", `/api/posts/${id}`, form, onProgress);
}
