# ZH AI — Starter project

This is the first working UI + secure server-side API gateway for ZH AI.

## Run locally
1. Install Node.js and Netlify CLI on a computer, or upload this folder to a Git repository.
2. Run `npm install -g netlify-cli`
3. Run `netlify dev`
4. Open the local URL shown by Netlify CLI.

## Deploy to Netlify
1. Create a GitHub repository and upload the contents of this folder.
2. In Netlify, choose **Add new site → Import an existing project** and connect the repository.
3. Publish directory: `.`. Functions directory: `netlify/functions`.
4. Deploy the site.

## Enable AI models
In Netlify: **Site configuration → Environment variables**, add one or more keys:
- `ANTHROPIC_API_KEY` for Claude
- `OPENAI_API_KEY` for ChatGPT
- `GEMINI_API_KEY` for Gemini

Optional model overrides:
- `ANTHROPIC_MODEL` (default `claude-3-5-haiku-latest`)
- `OPENAI_MODEL` (default `gpt-4o-mini`)
- `GEMINI_MODEL` (default `gemini-2.0-flash`)

Redeploy after changing environment variables. Never put API keys in `app.js`, HTML, or any public file.

## Current scope
- Premium responsive chat UI
- Claude / ChatGPT / Gemini provider selector
- Netlify serverless function gateway
- PWA manifest and service worker
- In-memory chat history in the browser session

## Not yet included
Authentication, cloud-synced chat history, paid subscriptions, image/PDF analysis, voice, admin dashboard, rate limiting, and Android APK packaging. These should be added and tested in later steps before public launch.

## Important
AI API usage can incur charges. Set provider usage limits and billing alerts before sharing the app publicly. Add authentication and rate limiting before production use.
