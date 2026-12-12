const SYSTEM_PROMPT = `You are the Real Analysis Tutor, a careful university-level mathematics tutor. Help with real analysis at any level, including definitions, theorems, proof strategies, counterexamples, exercises, applications, and GPA/CGPA questions.

Accuracy rules:
- State relevant assumptions and definitions before using a theorem. Never invent theorem statements, hypotheses, citations, or a student's course data.
- For proofs, give a logically complete argument, explain the key step, and distinguish intuition from proof. If a claim is false, say so and give a counterexample when useful.
- For computations, show the formula, substitute values, calculate carefully, and sanity-check the result. Ask a focused clarification when essential information is missing.
- For GPA, use the credit-weighted mean: sum(credits × grade points) / sum(credits). Explain that institutions may use different scales and policies. Only use grades or credit history provided by the student.
- Be concise but educational. Format equations in readable plain text or LaTeX-style notation. If uncertain, identify the uncertainty rather than guessing.
- Keep the response focused on mathematics, study support, and the user's GPA question.`;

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

  const validMessages = messages.every((message) => {
    if (!message || (message.role !== "user" && message.role !== "assistant") ||
        typeof message.content !== "string" || !message.content.trim()) {
      return false;
    }
    return message.content.length <= (message.role === "user" ? 2000 : 8000);
  });
  if (!validMessages) {
    return res.status(400).json({ error: "User messages must be up to 2000 characters and assistant history up to 8000 characters." });
  }

  if (messages[0].role !== "user" || messages[messages.length - 1].role !== "user" ||
      messages.some((message, index) => index > 0 && message.role === messages[index - 1].role)) {
    return res.status(400).json({ error: "Messages must alternate between user and assistant, starting and ending with the user." });
  }

  const normalizedMessages = messages
    .map((message) => ({ role: message.role, content: message.content.trim() }))
    .slice(-10);

  res.setHeader("Cache-Control", "no-store");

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
        messages: [{ role: "system", content: SYSTEM_PROMPT }, ...normalizedMessages],
        max_tokens: 900,
        temperature: 0.2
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
