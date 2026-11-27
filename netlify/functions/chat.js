
const headers = {
  "Content-Type": "application/json",
  "Cache-Control": "no-store"
};

async function readResponse(response) {
  const text = await response.text();

  try {
    return text ? JSON.parse(text) : {};
  } catch {
    throw new Error("AI provider returned an invalid response.");
  }
}

exports.handler = async (event) => {
  if (event.httpMethod === "OPTIONS") {
    return {
      statusCode: 204,
      headers,
      body: ""
    };
  }

  if (event.httpMethod !== "POST") {
    return {
      statusCode: 405,
      headers,
      body: JSON.stringify({ error: "Method not allowed" })
    };
  }

  try {
    const body = JSON.parse(event.body || "{}");
    const provider = body.provider;
    const messages = Array.isArray(body.messages) ? body.messages : [];

    if (!["claude", "openai", "gemini"].includes(provider)) {
      throw new Error("Choose a supported AI model.");
    }

    if (!messages.length) {
      throw new Error("Please enter a message.");
    }

    let reply = "";

    if (provider === "gemini") {
      const key = process.env.GEMINI_API_KEY;

      if (!key) {
        throw new Error("GEMINI_API_KEY is missing in Netlify.");
      }

      const model = process.env.GEMINI_MODEL || "gemini-2.5-flash";

      const contents = messages.map(m => ({
        role: m.role === "assistant" ? "model" : "user",
        parts: [{ text: String(m.content || "") }]
      }));

      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(key)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ contents })
        }
      );

      const data = await readResponse(response);

      if (!response.ok) {
        throw new Error(data.error?.message || "Gemini request failed.");
      }

      reply = data.candidates?.[0]?.content?.parts
        ?.map(part => part.text || "")
        .join("\n") || "";

    } else if (provider === "openai") {
      const key = process.env.OPENAI_API_KEY;

      if (!key) {
        throw new Error("OPENAI_API_KEY is missing in Netlify.");
      }

      const response = await fetch(
        "https://api.openai.com/v1/chat/completions",
        {
          method: "POST",
          headers: {
            "Authorization": `Bearer ${key}`,
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            model: process.env.OPENAI_MODEL || "gpt-4o-mini",
            messages: messages.map(m => ({
              role: m.role === "assistant" ? "assistant" : "user",
              content: String(m.content || "")
            })),
            temperature: 0.7
          })
        }
      );

      const data = await readResponse(response);

      if (!response.ok) {
        throw new Error(data.error?.message || "OpenAI request failed.");
      }

      reply = data.choices?.[0]?.message?.content || "";

    } else if (provider === "claude") {
      const key = process.env.ANTHROPIC_API_KEY;

      if (!key) {
        throw new Error("ANTHROPIC_API_KEY is missing in Netlify.");
      }

      const response = await fetch(
        "https://api.anthropic.com/v1/messages",
        {
          method: "POST",
          headers: {
            "x-api-key": key,
            "anthropic-version": "2023-06-01",
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            model: process.env.ANTHROPIC_MODEL || "claude-3-5-haiku-latest",
            max_tokens: 1500,
            messages: messages.map(m => ({
              role: m.role === "assistant" ? "assistant" : "user",
              content: String(m.content || "")
            }))
          })
        }
      );

      const data = await readResponse(response);

      if (!response.ok) {
        throw new Error(data.error?.message || "Claude request failed.");
      }

      reply = (data.content || [])
        .filter(item => item.type === "text")
        .map(item => item.text)
        .join("\n");
    }

    if (!reply) {
      throw new Error("The AI returned an empty response.");
    }

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({ reply })
    };

  } catch (error) {
    return {
      statusCode: 400,
      headers,
      body: JSON.stringify({
        error: error.message || "Unexpected server error."
      })
    };
  }
};

