# Grade & Real Analysis

A responsive academic dashboard for SGPA/CGPA calculation, future-grade planning, real-analysis learning, and an AI study tutor.

## Features

- Calculate semester GPA and cumulative CGPA using credit-weighted grade points.
- Plan the future GPA needed to reach a target CGPA and see when a goal is outside the 4.0 scale.
- Export the course record and results as CSV. Course and previous-record inputs are stored in the browser.
- Explore the weighted-mean, convex-combination, bounds, and convergence ideas that connect GPA to real analysis.
- Ask the AI tutor about definitions, theorem assumptions, proof reasoning, real-world applications, or GPA calculations.

The calculator and learning content work without an AI provider key. The AI tutor needs the server-side chat API and a valid provider key; opening `index.html` directly or serving it with a static-only server will not enable chat.

## Run locally

1. Install the Vercel CLI if it is not already available.
2. Create `.env.local` in the project root with your provider key. Do not commit this file or put the key in frontend code:

   ```text
   OPENAI_API_KEY=your_openai_api_key_here
   OPENAI_MODEL=gpt-4o-mini
   ```

3. Run `vercel dev` from the project root and open the local URL printed by Vercel.

The browser sends tutor messages to `/api/chat`. The serverless function validates the conversation and calls the configured OpenAI model without exposing the API key to visitors.

## Deploy with GitHub and Vercel

1. Push this project to GitHub and import it into Vercel with the repository root as the project root. Vercel serves `index.html` and detects `api/chat.js` as a serverless function.
2. In Vercel **Project Settings → Environment Variables**, set `OPENAI_API_KEY`. Optionally set `OPENAI_MODEL` (defaults to `gpt-4o-mini`). Never commit the key.
3. Redeploy. The AI tutor becomes available once the server-side key is configured.
