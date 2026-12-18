# AI Internship Interview Coach

A small bilingual (EN/中文) coach for students hunting for internships, built for Merry Shipmas (Open build).

**What it does**

1. Paste a job description and your resume/project summary → get 8 targeted interview questions, each labelled with what the interviewer is really testing.
2. Answer a question out loud, paste the text back → get a score and concrete fixes (numbers, trade-offs, structure, project grounding).
3. Track your applications on a simple board (demo data, stored only in your browser's localStorage).

**How it runs**

- No account, no API key needed: the built-in local rule engine (`engine.js`) generates questions and scores answers right in the browser, so the static demo works on GitHub Pages. The badge in the UI says `LOCAL` — it never pretends to be a hosted model.
- Optional: run `node server.js` (zero dependencies, Node ≥ 18) and set `NEBIUS_API_KEY` + `NEBIUS_MODEL` in a local `.env` to route generation/scoring through Nebius Token Factory's OpenAI-compatible API instead. Keys stay local; `.env` and `usage.json` are gitignored.

**Try it**

Open the live demo at https://tt-byx.github.io/ai-internship-interview-coach/ , keep the sample JD/resume or paste your own, hit "Generate 8 questions", then answer one and get scored. Toggle EN/中文 in the top corner.
