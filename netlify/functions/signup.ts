import type { Handler, HandlerEvent } from "@netlify/functions";

const handler: Handler = async (event: HandlerEvent) => {
  if (event.httpMethod !== "POST") {
    return { statusCode: 405, body: "Method Not Allowed" };
  }

  const recaptchaSecretKey = process.env.RECAPTCHA_SECRET_KEY;
  const managerApiUrl = process.env.MANAGER_API_URL;
  const managerApiKey = process.env.MANAGER_API_KEY;

  if (!recaptchaSecretKey || !managerApiUrl || !managerApiKey) {
    console.error("Missing environment variables");
    return { statusCode: 500, body: "Server configuration error" };
  }

  let body: Record<string, unknown>;
  try {
    body = JSON.parse(event.body || "{}");
  } catch {
    return { statusCode: 400, body: "Invalid JSON" };
  }

  // Honeypot check: if "website" field is filled, it's a bot
  // Return 200 so the bot thinks it succeeded
  if (body.website) {
    return {
      statusCode: 200,
      body: JSON.stringify({ message: "Anmeldung erfolgreich eingegangen." }),
    };
  }

  // Verify reCAPTCHA token
  const recaptchaToken = body.recaptcha_token;
  if (!recaptchaToken) {
    return { statusCode: 400, body: "reCAPTCHA token fehlt" };
  }

  try {
    const recaptchaResponse = await fetch(
      "https://www.google.com/recaptcha/api/siteverify",
      {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: `secret=${recaptchaSecretKey}&response=${recaptchaToken}`,
      }
    );

    const recaptchaResult = await recaptchaResponse.json();

    if (!recaptchaResult.success || recaptchaResult.score < 0.5) {
      console.warn("reCAPTCHA failed:", recaptchaResult);
      return { statusCode: 403, body: "reCAPTCHA Verifizierung fehlgeschlagen" };
    }
  } catch (error) {
    console.error("reCAPTCHA verification error:", error);
    return { statusCode: 500, body: "reCAPTCHA Verifizierung fehlgeschlagen" };
  }

  // Remove honeypot and recaptcha fields before forwarding
  const { website, recaptcha_token, ...formData } = body;

  // Forward to Manager API
  try {
    const managerResponse = await fetch(managerApiUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-API-Key": managerApiKey,
      },
      body: JSON.stringify(formData),
    });

    const managerResult = await managerResponse.text();

    return {
      statusCode: managerResponse.status,
      body: managerResult,
      headers: { "Content-Type": "application/json" },
    };
  } catch (error) {
    console.error("Manager API error:", error);
    return { statusCode: 502, body: "Fehler bei der Weiterleitung" };
  }
};

export { handler };
