const toggle = document.querySelector(".nav-toggle");
const nav = document.querySelector("#site-nav");
const form = document.querySelector("#quote-form");
const errorEl = document.querySelector("#form-error");
const successEl = document.querySelector("#form-success");

toggle?.addEventListener("click", () => {
  const open = nav.classList.toggle("is-open");
  toggle.setAttribute("aria-expanded", String(open));
});

nav?.querySelectorAll("a").forEach((link) => {
  link.addEventListener("click", () => {
    nav.classList.remove("is-open");
    toggle?.setAttribute("aria-expanded", "false");
  });
});

form?.addEventListener("submit", async (event) => {
  event.preventDefault();
  errorEl.hidden = true;
  successEl.hidden = true;

  const data = new FormData(form);
  const name = String(data.get("name") || "").trim();
  const email = String(data.get("email") || "").trim();
  const city = String(data.get("city") || "").trim();
  const property = String(data.get("property") || "").trim();
  const message = String(data.get("message") || "").trim();
  const services = data.getAll("services");

  if (!name || !email || !city || !property || !message) {
    errorEl.textContent = "Please complete name, email, city or community, property type, and job details.";
    errorEl.hidden = false;
    return;
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errorEl.textContent = "Please enter a valid email address.";
    errorEl.hidden = false;
    return;
  }

  if (services.length === 0) {
    errorEl.textContent = "Please choose at least one service.";
    errorEl.hidden = false;
    return;
  }

  const button = form.querySelector('button[type="submit"]');
  const label = button.textContent;
  button.disabled = true;
  button.textContent = "Sending...";

  try {
    const response = await fetch("/api/quote", { method: "POST", body: data });
    const result = await response.json().catch(() => ({}));
    if (!response.ok || !result.ok) throw new Error(result.error);
    successEl.hidden = false;
    form.reset();
  } catch (error) {
    // Network failures are TypeErrors with browser-specific wording.
    errorEl.textContent =
      (!(error instanceof TypeError) && error.message) ||
      "Sorry, your request could not be sent. Please check your connection and try again.";
    errorEl.hidden = false;
  } finally {
    button.disabled = false;
    button.textContent = label;
  }
});
