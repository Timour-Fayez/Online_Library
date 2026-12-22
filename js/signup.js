// js/signup.js - Sign-up validation & user creation

document.addEventListener("DOMContentLoaded", () => {
  if (typeof redirectIfAuthenticated === "function" && redirectIfAuthenticated()) {
    return;
  }

  const form = document.getElementById("signup-form") || document.querySelector("main form");
  const usernameInput = document.getElementById("username");
  const emailInput = document.getElementById("email");
  const passwordInput = document.getElementById("password");
  const confirmPasswordInput = document.getElementById("confirm-password");
  const roleSelect = document.getElementById("role");
  let feedbackEl = document.getElementById("signup-feedback") || document.getElementById("form-message");

  if (!form || !usernameInput || !emailInput || !passwordInput || !confirmPasswordInput || !roleSelect) {
    return;
  }

  if (!feedbackEl) {
    feedbackEl = document.createElement("p");
    feedbackEl.id = "signup-feedback";
    feedbackEl.setAttribute("role", "status");
    form.insertAdjacentElement("beforebegin", feedbackEl);
  }

  function applyValidity(field, message) {
    if (message) {
      if (typeof setError === "function") {
        setError(field, message);
      } else {
        field.setCustomValidity(message);
      }
    } else if (typeof clearError === "function") {
      clearError(field);
    } else {
      field.setCustomValidity("");
    }
  }

  function validateCustomRules() {
    const users = typeof getAll === "function" ? getAll("users") : [];

    // 1. Username: non-whitespace + unique (case-insensitive)
    const rawUser = usernameInput.value;
    const username = rawUser.trim();
    if (rawUser !== "" && username === "") {
      applyValidity(usernameInput, "Username cannot contain only spaces.");
    } else if (
      username !== "" &&
      users.some((u) => String(u.username || "").trim().toLowerCase() === username.toLowerCase())
    ) {
      applyValidity(usernameInput, "This username is already taken.");
    } else {
      applyValidity(usernameInput, "");
    }

    // 2. Email: non-whitespace + unique (case-insensitive)
    const rawEmail = emailInput.value;
    const email = rawEmail.trim().toLowerCase();
    if (rawEmail !== "" && email === "") {
      applyValidity(emailInput, "Email cannot contain only spaces.");
    } else if (
      email !== "" &&
      users.some((u) => String(u.email || "").trim().toLowerCase() === email)
    ) {
      applyValidity(emailInput, "This email is already registered.");
    } else {
      applyValidity(emailInput, "");
    }

    // 3. Password: non-whitespace check
    if (passwordInput.value !== "" && passwordInput.value.trim() === "") {
      applyValidity(passwordInput, "Password cannot contain only spaces.");
    } else {
      applyValidity(passwordInput, "");
    }

    // 4. Confirm password: must match password
    if (confirmPasswordInput.value !== "" && confirmPasswordInput.value !== passwordInput.value) {
      applyValidity(confirmPasswordInput, "Passwords do not match.");
    } else {
      applyValidity(confirmPasswordInput, "");
    }

    // 5. Role: must be User or Administrator
    const normalized = typeof normalizeRole === "function"
      ? normalizeRole(roleSelect.value)
      : roleSelect.value.trim().toLowerCase();
    if (roleSelect.value !== "" && normalized !== "user" && normalized !== "admin") {
      applyValidity(roleSelect, "Please select a valid role.");
    } else {
      applyValidity(roleSelect, "");
    }
  }

  [usernameInput, emailInput, passwordInput, confirmPasswordInput, roleSelect].forEach((el) => {
    el.addEventListener("input", validateCustomRules);
    el.addEventListener("change", validateCustomRules);
  });

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    feedbackEl.textContent = "";
    validateCustomRules();

    if (!form.checkValidity()) {
      form.reportValidity();
      return;
    }

    const normalizedRole = typeof normalizeRole === "function"
      ? normalizeRole(roleSelect.value)
      : roleSelect.value.trim().toLowerCase();

    const hashedPassword = await hashPassword(passwordInput.value);
    const created = insert("users", {
      username: usernameInput.value.trim(),
      email: emailInput.value.trim().toLowerCase(),
      password: hashedPassword,
      role: normalizedRole,
    });

    if (!created) {
      feedbackEl.className = "notice notice--error";
      feedbackEl.textContent = "Could not create account. Please try again.";
      return;
    }

    feedbackEl.className = "notice notice--success";
    feedbackEl.textContent = "Account created successfully! Redirecting to login...";
    setTimeout(() => {
      window.location.href = "login.html";
    }, 700);
  });
});