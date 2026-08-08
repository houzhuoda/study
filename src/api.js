const API = "/api";

export function getToken() {
  return localStorage.getItem("smms_token") || "";
}

export function setToken(token) {
  localStorage.setItem("smms_token", token);
}

export function clearToken() {
  localStorage.removeItem("smms_token");
  localStorage.removeItem("smms_user");
}

export function setUserInfo(user) {
  localStorage.setItem("smms_user", JSON.stringify(user));
}

export function getUserInfo() {
  try {
    return JSON.parse(localStorage.getItem("smms_user") || "null");
  } catch {
    return null;
  }
}

export async function api(path, options = {}) {
  const token = getToken();
  const res = await fetch(`${API}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
    body: options.body ? JSON.stringify(options.body) : undefined,
  });
  const data = await res.json();
  if (res.status === 401) {
    clearToken();
    window.location.href = "/login";
  }
  return data;
}

export function formatDate(iso) {
  if (!iso) return "-";
  const d = new Date(iso);
  return d.toLocaleString("zh-CN", {
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}
