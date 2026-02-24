const handler = async (event: { httpMethod: string; queryStringParameters: Record<string, string> | null; body: string | null }) => {
  if (event.httpMethod === "GET") {
    console.log("Facebook challenge request");
    const challenge = event.queryStringParameters?.["hub.challenge"];
    const verifyToken = event.queryStringParameters?.["hub.verify_token"];
    const mode = event.queryStringParameters?.["hub.mode"];

    if (
      process.env.FACEBOOK_VERIFY_TOKEN !== verifyToken ||
      mode !== "subscribe"
    ) {
      return { statusCode: 401, body: "Not allowed" };
    }
    return { statusCode: 200, body: challenge || "" };
  }

  if (event.httpMethod === "POST") {
    try {
      const body = JSON.parse(event.body || "{}");
      let isPostAddedOrEdited = false;

      const entries = Array.isArray(body) ? body : [body];

      for (const entry of entries) {
        if (entry.object === "page") {
          for (const entryItem of entry.entry || []) {
            for (const change of entryItem.changes || []) {
              if (
                change.field === "feed" &&
                (change.value.item === "post" ||
                  change.value.item === "status") &&
                (change.value.verb === "add" ||
                  change.value.verb === "edited")
              ) {
                isPostAddedOrEdited = true;
              }
            }
          }
        }
      }

      if (isPostAddedOrEdited) {
        console.log("New post added or edited. Triggering site rebuild.");
        await fetch(process.env.NETLIFY_BUILD_HOOK!, {
          method: "POST",
          headers: { "content-type": "application/json" },
        });
        return { statusCode: 200, body: "Rebuild triggered" };
      }

      console.log(`Feed update (no rebuild needed): ${event.body}`);
      return { statusCode: 200, body: "OK" };
    } catch (error) {
      console.error("Facebook webhook error:", error);
      return {
        statusCode: 422,
        body: `Something went wrong. ${error}`,
      };
    }
  }

  return { statusCode: 405, body: "Method Not Allowed" };
};

export { handler };
