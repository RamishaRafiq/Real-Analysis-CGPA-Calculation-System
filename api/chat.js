const SYSTEM_PROMPT = `You are a concise, supportive study tutor for GPA calculations and introductory real analysis. Explain concepts accurately with clear steps and examples. For GPA questions, use the standard credit-weighted formula and remind students that grading scales vary by institution. Do not claim access to the user's grades unless they provide them in chat.`;

module.exports = async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Use POST to send a chat message." });
  }

  if (!process.env.OPENAI_API_KEY) {
    return res.status(503).json({ error: "AI tutor is not configured. Add OPENAI_API_KEY in Vercel project settings." });
  }

  let body = req.body;
  if (typeof body === "string") {
    try {
      body = JSON.parse(body);
    } catch {
      return res.status(400).json({ error: "Request body must be valid JSON." });
    }
  }

  const messages = body && body.messages;
  if (!Array.isArray(messages) || messages.length < 1 || messages.length > 10) {
    return res.status(400).json({ error: "Send between 1 and 10 chat messages." });
  }

  const validMessages = messages.every((message) =>
    message &&
    (message.role === "user" || message.role === "assistant") &&
    typeof message.content === "string" &&
    message.content.trim().length > 0 &&
    message.content.length <= 1000
  );
  if (!validMessages) {
    return res.status(400).json({ error: "Each message must be a non-empty user or assistant message up to 1000 characters." });
  }

  let upstream;
  try {
    upstream = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: process.env.OPENAI_MODEL || "gpt-4o-mini",
        messages: [{ role: "system", content: SYSTEM_PROMPT }, ...messages],
        max_tokens: 500
      }),
      signal: AbortSignal.timeout(20000)
    });
  } catch {
    return res.status(502).json({ error: "The AI provider could not be reached. Please try again." });
  }

  if (!upstream.ok) {
    return res.status(502).json({ error: "The AI provider could not complete your request. Check the API key and try again." });
  }

  let result;
  try {
    result = await upstream.json();
  } catch {
    return res.status(502).json({ error: "The AI provider returned an invalid response." });
  }

  const reply = result.choices && result.choices[0] && result.choices[0].message && result.choices[0].message.content;
  if (typeof reply !== "string" || !reply.trim()) {
    return res.status(502).json({ error: "The AI provider returned an empty response." });
  }

  return res.status(200).json({ reply: reply.trim() });
};
