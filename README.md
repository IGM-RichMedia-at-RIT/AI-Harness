# AI Harness

Starter for the IGME-430 AI harness demo: an Express app that talks to RIT's GenAI server and lets
the AI call functions on our server. The page runs as-is. We write the chat part in class, in
`src/controllers/ai.js`.

## Setup

1. `npm install`
2. Copy `.env.example` to a new file named `.env` and paste your key after `GCCIS_API_KEY=`.
3. `npm run nodemon`, then open http://localhost:3000

Nodemon doesn't watch `.env`. After you change it, type `rs` in the terminal and press Enter.

## Getting a key

Ask me and I'll add you to the project on RIT's GenAI server. Then log in at
https://api.genai.gccis.rit.edu with your RIT account, open the project, click **Create Key**, and
paste the key into `.env`.

Don't commit `.env` (it's in `.gitignore`). If a key ends up on GitHub, tell me and we'll revoke it.

## Notes

- `src/controllers/ai.js` is the only file we type in. The domo list is just an array in
  `src/models/domos.js`, so it empties when the server restarts.
- `GCCIS_MODEL` in `.env` picks the model. `qwen3:8b` is fast and handles tools well. Some models
  can't use tools and return an error if you send them a tool list.
