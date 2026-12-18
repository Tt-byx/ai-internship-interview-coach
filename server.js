// AI Internship Interview Coach — Merry Shipmas MVP skeleton
// Zero dependencies (Node 18+). Run: node server.js -> http://localhost:3000
// Real inference: set NEBIUS_API_KEY + NEBIUS_MODEL in.env (never commit.env).
// Without a key it runs the built-in local rule engine (badge: LOCAL). The static
// page also works standalone on GitHub Pages via engine.js fallback.
const http = require('http');
const fs = require('fs');
const path = require('path');

try { // tiny.env loader, no dependency
for (const line of fs.readFileSync(path.join(__dirname, '.env'), 'utf8').split('\n')) {
const m = line.match(/^\s*([A-Z_]+)\s*=\s*(.+)\s*$/);
if (m &&!process.env[m[1]]) process.env[m[1]] = m[2];
}
} catch {}

const PORT = process.env.PORT || 3000;
const BASE = (process.env.NEBIUS_BASE_URL || 'https://api.tokenfactory.nebius.com/v1').replace(/\/$/, '');
const MODEL = process.env.NEBIUS_MODEL || '';
const KEY = process.env.NEBIUS_API_KEY || '';
const {localQuestions,localScore}=require('./engine.js');
const USAGE_FILE = path.join(__dirname, 'usage.json'); // local token log for Nebius proof-of-use

function logUsage(entry) {
let rows = [];
try { rows = JSON.parse(fs.readFileSync(USAGE_FILE, 'utf8'));} catch {}
rows.push(entry);
fs.writeFileSync(USAGE_FILE, JSON.stringify(rows, null, 2));
}

async function chat(mode, fields, system, user) {
const t0 = Date.now();
if (!KEY ||!MODEL) { // LOCAL engine: real rule-based demo, no key needed; badge says LOCAL
const text = mode==='score' ? localScore(fields.answer) : localQuestions(fields.jd, fields.resume);
return { text, model: 'LOCAL rule engine', latencyMs: Date.now() - t0, tokens: 0, tokPerSec: 0, mock: false, local: true};
}
const r = await fetch(`${BASE}/chat/completions`, {
method: 'POST',
headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${KEY}`},
// max_tokens caps per-call cost if the Nebius account has no free quota; raise only if answers truncate.
body: JSON.stringify({ model: MODEL, max_tokens: 900, messages: [{ role: 'system', content: system}, { role: 'user', content: user}]}),
signal: AbortSignal.timeout(60000),
});
if (!r.ok) throw new Error(`Nebius API ${r.status}: ${(await r.text()).slice(0, 200)}`);
const data = await r.json();
const latencyMs = Date.now() - t0;
const tokens = data.usage?.total_tokens || 0;
const out = { text: data.choices[0].message.content, model: data.model || MODEL, latencyMs, tokens, tokPerSec: latencyMs? Math.round(tokens / (latencyMs / 1000)): 0, mock: false};
logUsage({ at: new Date().toISOString(), model: out.model, latencyMs, tokens});
return out;
}


const PROMPTS = {
questions: (jd, resume) => ['你是资深面试官。只输出题号、题干、一句话出题意图，不要答案。',
`根据以下 JD 和简历出 8 道面试题：4 道技术题紧扣 JD 关键词，2 道项目深挖题紧扣简历项目，2 道行为题。\n\nJD:\n${jd}\n\n简历:\n${resume}`],
score: (q, a) => ['你是面试官，按三条打分：是否答到关键点（40 分）、有没有具体例子/数据（30 分）、有没有提到踩坑或权衡（30 分）。输出分数 + 不超过 40 字的改进建议，最后给一句话总结。',
`题目：${q}\n\n我的回答：${a}`],
};

const server = http.createServer(async (req, res) => {
const send = (code, body, type = 'application/json') => { res.writeHead(code, { 'Content-Type': type}); res.end(body);};
if (req.method === 'GET' && (req.url === '/' || req.url === '/index.html')) {
return send(200, fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8'), 'text/html; charset=utf-8');
}
if (req.method === 'GET' && req.url === '/engine.js') {
return send(200, fs.readFileSync(path.join(__dirname, 'engine.js'), 'utf8'), 'text/javascript; charset=utf-8');
}
if (req.method === 'POST' && req.url === '/api/coach') {
let raw = ''; req.on('data', c => { raw += c; if (raw.length > 65536) req.destroy(); }); // 64KB cap: JD+resume fit, abuse doesn't
req.on('end', async () => {
try {
const { mode, jd = '', resume = '', question = '', answer = ''} = JSON.parse(raw || '{}');
if (!PROMPTS[mode]) return send(400, JSON.stringify({ error: 'mode must be questions|score'}));
const [sys, user] = PROMPTS[mode](mode === 'score'? question: jd, mode === 'score'? answer: resume);
send(200, JSON.stringify(await chat(mode, {jd,resume,question,answer}, sys, user)));
} catch (e) { send(500, JSON.stringify({ error: String(e.message || e)}));}
});
return;
}
send(404, JSON.stringify({ error: 'not found'}));
});
server.listen(PORT, () => console.log(`Interview Coach on http://localhost:${PORT} (${KEY && MODEL? 'Nebius: ' + MODEL: 'LOCAL engine'})`));
