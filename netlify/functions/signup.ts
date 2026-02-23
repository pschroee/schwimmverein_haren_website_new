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
        Accept: "application/json",
        "X-API-Key": managerApiKey,
      },
      body: JSON.stringify(formData),
    });

    const managerResult = await managerResponse.text();

    // Try to parse as JSON — if it fails, the manager returned HTML (error page)
    let jsonResult: Record<string, unknown>;
    try {
      jsonResult = JSON.parse(managerResult);
    } catch {
      console.error(
        `Manager returned non-JSON (status ${managerResponse.status}):`,
        managerResult.substring(0, 500)
      );
      return {
        statusCode: 502,
        body: JSON.stringify({
          message:
            "Es ist ein Fehler bei der Verarbeitung aufgetreten. Bitte versuche es später erneut.",
        }),
        headers: { "Content-Type": "application/json" },
      };
    }

    // Don't forward server errors to the user
    if (managerResponse.status >= 500) {
      console.error(
        `Manager returned server error (status ${managerResponse.status}):`,
        JSON.stringify(jsonResult).substring(0, 500)
      );
      return {
        statusCode: 502,
        body: JSON.stringify({
          message:
            "Es ist ein Fehler bei der Verarbeitung aufgetreten. Bitte versuche es später erneut.",
        }),
        headers: { "Content-Type": "application/json" },
      };
    }

    return {
      statusCode: managerResponse.status,
      body: JSON.stringify(jsonResult),
      headers: { "Content-Type": "application/json" },
    };
  } catch (error) {
    console.error("Manager API error:", error);
    return {
      statusCode: 502,
      body: JSON.stringify({
        message:
          "Der Server ist derzeit nicht erreichbar. Bitte versuche es später erneut.",
      }),
      headers: { "Content-Type": "application/json" },
    };
  }
};

export { handler };
