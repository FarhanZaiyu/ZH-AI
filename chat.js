// Server-side AI gateway. Keep provider API keys in Netlify environment variables.
const headers = { "Content-Type": "application/json", "Cache-Control": "no-store" };
exports.handler = async (event) => {
  if (event.httpMethod === "OPTIONS") return { statusCode: 204, headers: { ...headers, "Access-Control-Allow-Origin": "*" }, body: "" };
  if (event.httpMethod !== "POST") return { statusCode: 405, headers, body: JSON.stringify({ error: "Method not allowed" }) };
  try {
    const body = JSON.parse(event.body || "{}");
    const provider = body.provider;
    const messages = Array.isArray(body.messages) ? body.messages : [];
    if (!["claude", "openai", "gemini"].includes(provider)) throw new Error("Choose a supported AI model.");
    if (!messages.length) throw new Error("Please enter a message.");
    let reply = "";
    if (provider === "openai") {
      const key = process.env.OPENAI_API_KEY;
      if (!key) throw new Error("OPENAI_API_KEY is missing in Netlify environment variables.");
      const r = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST", headers: { "Authorization": `Bearer ${key}`, "Content-Type": "application/json" },
        body: JSON.stringify({ model: process.env.OPENAI_MODEL || "gpt-4o-mini", messages: messages.map(m => ({ role: m.role === "assistant" ? "assistant" : "user", content: m.content })), temperature: 0.7 })
      });
      const d = await r.json(); if (!r.ok) throw new Error(d.error?.message || "OpenAI request failed.");
      reply = d.choices?.[0]?.message?.content || "";
    } else if (provider === "claude") {
      const key = process.env.ANTHROPIC_API_KEY;
      if (!key) throw new Error("ANTHROPIC_API_KEY is missing in Netlify environment variables.");
      const r = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST", headers: { "x-api-key": key, "anthropic-version": "2023-06-01", "Content-Type": "application/json" },
        body: JSON.stringify({ model: process.env.ANTHROPIC_MODEL || "claude-3-5-haiku-latest", max_tokens: 1500, messages: messages.map(m => ({ role: m.role === "assistant" ? "assistant" : "user", content: m.content })) })
      });
      const d = await r.json(); if (!r.ok) throw new Error(d.error?.message || "Claude request failed.");
      reply = (d.content || []).filter(x => x.type === "text").map(x => x.text).join("\n");
    } else {
      const key = process.env.GEMINI_API_KEY;
      if (!key) throw new Error("GEMINI_API_KEY is missing in Netlify environment variables.");
      const model = process.env.GEMINI_MODEL || "gemini-2.0-flash";
      const contents = messages.map(m => ({ role: m.role === "assistant" ? "model" : "user", parts: [{ text: String(m.content || "") }] }));
      const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(key)}`, {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ contents })
      });
      const d = await r.json(); if (!r.ok) throw new Error(d.error?.message || "Gemini request failed.");
      reply = d.candidates?.[0]?.content?.parts?.map(p => p.text || "").join("\n") || "";
    }
    return { statusCode: 200, headers, body: JSON.stringify({ reply }) };
  } catch (err) {
    return { statusCode: 400, headers, body: JSON.stringify({ error: err.message || "Unexpected server error." }) };
  }
};
