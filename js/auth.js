// js/auth.js - Session management, Route Guards & SHA-256 Hashing

const SESSION_KEY = "onlineLibrary_session";

function normalizeRole(role) {
  if (!role) return "";
  const r = String(role).trim().toLowerCase();
  if (r === "admin" || r === "administrator") return "admin";
  if (r === "user") return "user";
  return r;
}

async function hashPassword(plainText) {
  const encoder = new TextEncoder();
  const data = encoder.encode(plainText);
  const hashBuffer = await crypto.subtle.digest("SHA-256", data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, "0")).join("");
}

function setSession(user) {
  try {
    const sessionData = {
      id: user.id,
      username: user.username,
      role: normalizeRole(user.role),
    };
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(sessionData));
    return true;
  } catch {
    return false;
  }
}

function getSession() {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return null;
    parsed.role = normalizeRole(parsed.role);
    return parsed;
  } catch {
    return null;
  }
}

function clearSession() {
  sessionStorage.removeItem(SESSION_KEY);
}

function getHomePageByRole(role) {
  return normalizeRole(role) === "admin" ? "admin-books.html" : "catalogue.html";
}

function hidePageUntilAuth() {
  document.documentElement.style.visibility = "hidden";
}

function showPage() {
  document.documentElement.style.visibility = "visible";
}

function requireLogin() {
  hidePageUntilAuth();
  const session = getSession();
  if (!session) {
    window.location.replace("login.html");
    return false;
  }
  showPage();
  return true;
}

function requireRole(allowedRole) {
  hidePageUntilAuth();
  const session = getSession();
  if (!session) {
    window.location.replace("login.html");
    return false;
  }
  if (normalizeRole(session.role) !== normalizeRole(allowedRole)) {
    window.location.replace(getHomePageByRole(session.role));
    return false;
  }
  showPage();
  return true;
}

function redirectIfAuthenticated() {
  hidePageUntilAuth();
  const session = getSession();
  if (session) {
    window.location.replace(getHomePageByRole(session.role));
    return true;
  }
  showPage();
  return false;
}