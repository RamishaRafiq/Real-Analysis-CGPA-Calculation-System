# Grade & Real Analysis

A browser-based SGPA/CGPA calculator with real-analysis lessons and an optional AI study tutor.

## Run locally

Open `index.html` for the calculator and lessons. The AI tutor requires the serverless `/api/chat` endpoint, so run the project with Vercel locally (`vercel dev`) to test chat.

## Deploy with GitHub and Vercel

1. Push this project to a GitHub repository and import that repository in Vercel. Leave the project root at the repository root; Vercel serves `index.html` and detects `api/chat.js` as a serverless function.
2. In Vercel **Project Settings → Environment Variables**, set `OPENAI_API_KEY` to your OpenAI API key. Optionally set `OPENAI_MODEL` (defaults to `gpt-4o-mini`). Do not put API keys in frontend files or commit them.
3. Redeploy. The calculator and lessons work without the AI key; chat becomes available after the server-side key is configured.

The browser sends chat messages only to this project's `/api/chat` route. The route validates requests and calls OpenAI without exposing the API key to visitors.
