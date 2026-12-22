// js/login.js - User authentication & role-based redirect

document.addEventListener("DOMContentLoaded", () => {
  if (typeof redirectIfAuthenticated === "function" && redirectIfAuthenticated()) {
    return;
  }

  const form = document.getElementById("login-form") || document.querySelector("main form");
  const usernameInput = document.getElementById("login-username") || document.getElementById("username");
  const passwordInput = document.getElementById("login-password") || document.getElementById("password");
  let errorEl = document.getElementById("login-error") || document.getElementById("form-message");

  if (!form || !usernameInput || !passwordInput) return;

  if (!errorEl) {
    errorEl = document.createElement("p");
    errorEl.id = "login-error";
    errorEl.className = "error";
    errorEl.setAttribute("role", "alert");
    form.insertAdjacentElement("beforebegin", errorEl);
  }

  function showLoginError(msg) {
    errorEl.textContent = msg;
    errorEl.hidden = false;
  }

  function clearLoginError() {
    errorEl.textContent = "";
    errorEl.hidden = true;
  }

  [usernameInput, passwordInput].forEach((field) => {
    field.addEventListener("input", () => {
      field.setCustomValidity("");
      clearLoginError();
    });
  });

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    clearLoginError();

    const username = usernameInput.value.trim();
    const password = passwordInput.value;

    if (!username) {
      usernameInput.setCustomValidity("Username is required.");
      usernameInput.reportValidity();
      return;
    }
    if (!password) {
      passwordInput.setCustomValidity("Password is required.");
      passwordInput.reportValidity();
      return;
    }

    const users = typeof getAll === "function" ? getAll("users") : [];
    const user = users.find(
      (u) => String(u.username || "").trim().toLowerCase() === username.toLowerCase()
    );

    const hashedInput = await hashPassword(password);
    if (!user || user.password !== hashedInput) {
      showLoginError("Invalid username or password");
      return;
    }

    if (!setSession(user)) {
      showLoginError("Could not start session. Please check browser storage.");
      return;
    }

    window.location.href = getHomePageByRole(user.role);
  });
});