// Files in public/ are served by Cloudflare directly. This Worker only runs for
// other paths, and handles the quote form at POST /api/quote.
const FROM = { email: "quotes@dranibsproperty.com", name: "Dranibs website" };
const LIMITS = { name: 100, email: 200, phone: 40, city: 100, property: 60, message: 5000 };

const reply = (status, error) => Response.json(error ? { error } : { ok: true }, { status });

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname !== "/api/quote") return new Response("Page not found", { status: 404 });
    if (request.method !== "POST") return reply(405, "Method not allowed.");
    if (request.headers.get("Origin") !== url.origin) return reply(403, "Request not allowed.");

    let data;
    try {
      data = await request.formData();
    } catch {
      return reply(400, "The form could not be read.");
    }

    // Hidden field that people never see; bots tend to fill it in.
    if (data.get("website")) return reply(200);

    const q = {};
    for (const [key, max] of Object.entries(LIMITS)) {
      q[key] = String(data.get(key) || "").trim();
      if (q[key].length > max) return reply(400, `The ${key} field is too long.`);
      if (key !== "message") q[key] = q[key].replace(/\s+/g, " ");
    }
    const services = data.getAll("services").slice(0, 20).map((s) => String(s).slice(0, 60));

    if (!q.name || !q.city || !q.property || !q.message || !services.length) {
      return reply(400, "Please complete all required fields.");
    }
    if (!/^[^\s@<>,;]+@[^\s@<>,;]+\.[^\s@<>,;]+$/.test(q.email)) {
      return reply(400, "Please enter a valid email address.");
    }

    try {
      if (!env.QUOTE_TO) throw new Error("The QUOTE_TO secret is not set");
      await env.EMAIL.send({
        to: env.QUOTE_TO,
        from: FROM,
        replyTo: q.email,
        subject: `Quote request: ${q.name}, ${q.city}`,
        text: [
          `Name: ${q.name}`,
          `Email: ${q.email}`,
          `Phone: ${q.phone || "not given"}`,
          `City or community: ${q.city}`,
          `Property type: ${q.property}`,
          `Services: ${services.join(", ")}`,
          "",
          "Job details:",
          q.message,
        ].join("\n"),
      });
    } catch (error) {
      console.error("Quote email failed:", error?.code, error?.message);
      return reply(502, "Sorry, your request could not be sent. Please try again in a few minutes.");
    }
    return reply(200);
  },
};
