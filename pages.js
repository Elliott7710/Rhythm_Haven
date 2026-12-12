// ===== Shared helpers and simple page logic =====
// Everything is saved in the browser (localStorage) only. There is no server in this prototype.
function readDemoValue(key, fallback) {
  try {
    return localStorage.getItem(key) || fallback;
  } catch (error) {
    console.warn(`Could not read ${key} from browser storage.`, error);
    return fallback;
  }
}
function writeDemoValue(key, value) {
  try {
    localStorage.setItem(key, value);
    return true;
  } catch (error) {
    console.warn(`Could not save ${key} to browser storage.`, error);
    return false;
  }
}
function removeDemoValue(key) {
  try {
    localStorage.removeItem(key);
    return true;
  } catch (error) {
    console.warn(`Could not clear ${key} from browser storage.`, error);
    return false;
  }
}
function getDemoUser() {
  try {
    return JSON.parse(localStorage.getItem("rhythm-haven-user") || "{}");
  } catch (error) {
    console.warn("Could not read the demo listener profile.", error);
    return {};
  }
}
function setDemoUser(user) {
  try {
    localStorage.setItem("rhythm-haven-user", JSON.stringify(user));
    return true;
  } catch (error) {
    console.warn("Could not save the demo listener profile.", error);
    return false;
  }
}

// ----- Plan state -----
// Premium has an end date. When the paid period (or free trial) ends without renewal,
// the account goes back to Basic, as described in the case study.
function syncPlanExpiry() {
  const plan = readDemoValue("rhythm-haven-plan", "Basic");
  const end = readDemoValue("rhythm-haven-plan-end", "");
  if (plan === "Premium" && end && new Date(end).getTime() < Date.now()) {
    writeDemoValue("rhythm-haven-plan", "Basic");
    removeDemoValue("rhythm-haven-plan-end");
    removeDemoValue("rhythm-haven-trial");
  }
}
function getPlanState() {
  syncPlanExpiry();
  return {
    plan: readDemoValue("rhythm-haven-plan", "Basic"),
    end: readDemoValue("rhythm-haven-plan-end", ""),
    trial: readDemoValue("rhythm-haven-trial", "") === "on"
  };
}
function formatDate(iso) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("en-MY", { day: "numeric", month: "short", year: "numeric" });
}
// The body gets data-plan="Basic|Premium" so CSS can show/hide ads and offline badges.
document.body.setAttribute("data-plan", getPlanState().plan);

// ----- Listener sign-in and registration (simulated, nothing is really authenticated) -----
const loginForm = document.getElementById("login-form");
const registerForm = document.getElementById("register-form");
const authMessage = document.getElementById("auth-message");
if (loginForm && registerForm) {
  const loginView = document.getElementById("login-view");
  const registerView = document.getElementById("register-view");
  const rememberedEmail = readDemoValue("rhythm-haven-remembered-email", "");
  if (rememberedEmail) {
    loginForm.elements.email.value = rememberedEmail;
    loginForm.elements.remember.checked = true;
  }
  document.getElementById("show-register").addEventListener("click", () => {
    loginView.hidden = true;
    registerView.hidden = false;
    registerView.querySelector("input").focus();
    authMessage.textContent = "";
  });
  document.getElementById("show-login").addEventListener("click", () => {
    registerView.hidden = true;
    loginView.hidden = false;
    loginView.querySelector("input").focus();
    authMessage.textContent = "";
  });
  document.getElementById("forgot-password").addEventListener("click", () => {
    authMessage.textContent = "Password recovery is a visual demo. No account email is sent.";
  });
  loginForm.addEventListener("submit", event => {
    event.preventDefault();
    const email = new FormData(loginForm).get("email").toString().trim();
    const user = getDemoUser();
    const name = user.email === email && user.name ? user.name : email.split("@")[0];
    const saved = setDemoUser({ name, email });
    if (loginForm.elements.remember.checked) writeDemoValue("rhythm-haven-remembered-email", email);
    else removeDemoValue("rhythm-haven-remembered-email");
    authMessage.textContent = saved
      ? `Signed in as ${email}. This is a local prototype session.`
      : "Signed in for this demo. Browser storage is unavailable, so the profile will not persist.";
    const homeLink = document.createElement("a");
    homeLink.href = "./index.html";
    homeLink.textContent = " Start listening";
    authMessage.append(homeLink);
  });
  registerForm.addEventListener("submit", event => {
    event.preventDefault();
    const fields = new FormData(registerForm);
    const user = { name: fields.get("name").toString().trim(), email: fields.get("email").toString().trim() };
    const saved = setDemoUser(user);
    // Every new member starts as a Normal User on the free Basic plan.
    writeDemoValue("rhythm-haven-plan", "Basic");
    writeDemoValue("rhythm-haven-role", "Normal User");
    authMessage.textContent = saved
      ? `Welcome to Rhythm Haven, ${user.name}. Your Basic account is ready.`
      : `Welcome, ${user.name}. The account is only available for this visit because browser storage is unavailable.`;
    const plansLink = document.createElement("a");
    plansLink.href = "./subscription.html";
    plansLink.textContent = " See Premium plans";
    authMessage.append(plansLink);
  });
}

// ----- Home page plan cards -----
// Premium is bought on the plans/checkout pages. Basic can be chosen here at any time.
document.querySelectorAll("[data-plan-choice]").forEach(button => {
  button.addEventListener("click", () => {
    const feedback = document.getElementById("plan-feedback");
    const state = getPlanState();
    if (state.plan === "Premium") {
      feedback.textContent = state.end
        ? `Your Premium plan stays active until ${formatDate(state.end)}. After that you return to Basic unless you renew.`
        : "Your Premium plan is active.";
      return;
    }
    const saved = writeDemoValue("rhythm-haven-plan", "Basic");
    feedback.textContent = saved
      ? "You are on Basic. You can upgrade to Premium at any time."
      : "Basic selected for this visit. Browser storage is unavailable.";
    document.querySelectorAll("[data-plan-choice]").forEach(choice => {
      choice.setAttribute("aria-pressed", String(choice === button));
    });
  });
});
const homePlanLabel = document.getElementById("home-plan-label");
if (homePlanLabel) homePlanLabel.textContent = `${getPlanState().plan.toUpperCase()} MEMBER`;

// ----- Profile: display name and (demo) password change -----
const profileForm = document.getElementById("profile-form");
if (profileForm) {
  const user = getDemoUser();
  const displayName = document.getElementById("display-name");
  const savedName = user.name || "Aiman Rahman";
  displayName.value = savedName;
  document.getElementById("profile-heading-name").textContent = savedName;
  profileForm.addEventListener("submit", event => {
    event.preventDefault();
    const updatedUser = { ...getDemoUser(), name: displayName.value.trim() };
    const saved = setDemoUser(updatedUser);
    document.getElementById("profile-heading-name").textContent = updatedUser.name;
    document.getElementById("profile-message").textContent = saved
      ? "Your display name has been saved on this browser."
      : "Your display name changed for this visit. Browser storage is unavailable.";
  });
}
const passwordForm = document.getElementById("password-form");
if (passwordForm) {
  passwordForm.addEventListener("submit", event => {
    event.preventDefault();
    const fields = new FormData(passwordForm);
    const password = fields.get("password").toString();
    const confirmation = fields.get("confirm-password").toString();
    const feedback = document.getElementById("password-message");
    if (password.length < 8) {
      feedback.textContent = "Use at least 8 characters for the demo password.";
    } else if (password !== confirmation) {
      feedback.textContent = "Those passwords do not match yet.";
    } else {
      feedback.textContent = "Password change confirmed for this demo only. The password was not stored.";
      passwordForm.reset();
    }
  });
}
