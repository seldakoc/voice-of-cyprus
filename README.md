# Voice of Cyprus

**AI-Powered Citizen Participation Platform**
*Your Voice. Your Ideas. Our Future.*

Voice of Cyprus is a non-partisan civic engagement platform prototype for North Cyprus (TRNC). Citizens can share public concerns, submit proposals, support or oppose ideas, comment, answer community polls and explore community priorities on a public dashboard. A **local** large language model (Qwen3 4B via Ollama) helps citizens write clear proposals and helps institutions understand submitted feedback. It needs no cloud, no API keys and costs nothing.

> Independent university project. Not affiliated with any government institution or political party. Initial data is fictional. Community votes are not official elections, and AI-generated insights do not represent verified public opinion or official government decisions.

---

## 1. Political and social objectives

- **Strengthen democratic participation** beyond elections by giving citizens a simple, everyday channel to raise issues.
- **Improve communication** between citizens and public institutions, with a transparent status history for each proposal (Submitted → Under Review → In Progress → Resolved / Rejected).
- **Stay politically neutral.** No parties, politicians or ideologies are endorsed, and the AI prompts explicitly forbid it.
- **Include everyone.** Anonymous submissions are allowed, the interface is available in English and Turkish, and the AI assistant helps people who find formal writing difficult.
- **Protect privacy and cut costs** with local AI, which matters for public-sector budgets.

## 2. Main features

| Area | Features |
|---|---|
| Home | Hero, live statistics, trending proposals, community priorities, recent proposals, "how it works", local AI introduction |
| Explore Proposals | Search, category / district / status filters, sort (recent, supported, discussed), detail view, support/oppose (change or remove vote), comments, status history, copy to clipboard, CSV export |
| Submit a Proposal | Manual form with validation, **AI-assisted submission** (fields highlighted, editable, accept/discard), **AI category suggestion**, anonymous option |
| Community Polls | Vote once per browser, percentages and bar charts, open/closed polls |
| Public Dashboard | Stat tiles, bar / donut / horizontal bar / area trend charts (Recharts), most supported, poll results, recent activity, CSV export, print-friendly |
| AI Community Insights | AI status, number of proposals analysed, generate/regenerate, overview, recurring concerns, themes, similar proposal groups, timestamp, data used, saved locally, export as .txt |
| My Activity | Your proposals, votes, comments, poll participation and timeline (local browser ID) |
| Admin Panel (demo) | Search/filter, change status with explanation, delete with confirmation, create/close/reopen/delete polls, statistics, CSV export, **Reset Demo Data** |
| Proposal Map | Offline SVG map of North Cyprus, one bubble per district sized by proposals / support / open / resolved, category filter, district panel with top topics and most-supported proposals, link to filtered Explore |
| Similar proposals | While typing a proposal, similar existing ones appear live ("support it instead?"). Each proposal page shows related proposals. Admin and institutions see likely duplicate pairs. Runs locally in JavaScript (TF-IDF, works across English and Turkish) |
| Moderation | Instant rule check (insults, hate, spam, personal data, political campaigning) + optional AI check on submit. Clean text is published; flagged text goes to a human moderation queue. Citizens can report proposals and comments. Admin approves/removes, can ask the AI for a second opinion |
| Institution Portal (demo) | 14 demo accounts (6 municipalities, 8 departments). Each sees only its district or categories, sorted by priority, writes an official response (optionally drafted by AI, always edited by a human) and updates the status |
| Photos | Up to 3 photos per proposal, compressed in the browser, location data (EXIF/GPS) removed, stored in IndexedDB, gallery with keyboard-accessible viewer |
| Follow & notifications | Follow a proposal and get notified about status changes and official responses; optional desktop notifications |
| Response ratings | Citizens rate each official response ("Was this response helpful?"). The satisfaction rate appears on the Public Dashboard and in the Institution Portal |
| Demo sign-in | The Admin Panel and the Institution Portal ask for a demo password: **`demo2026`**. It is checked in the browser only (no real security); it shows where a verified login would go |
| First-visit tour | A 5-step tour on first visit explains the main features; replay it with the **?** button in the top bar |
| Languages | Full interface in **English and Türkçe**. AI answers follow the interface language. One-click AI translation of any proposal into your language |
| Accessibility & mobile | Text size (3 levels), high-contrast mode, reduce motion, skip link, keyboard navigation, mobile bottom navigation, **installable as an app (PWA)** with offline app shell |
| General | Light/dark mode, responsive sidebar, toasts, notification centre, empty states, AI Online / Processing / Offline indicator |

## 3. Architecture

```
 Citizen ──► React Frontend (Vite, port 5173)
                 │   LocalStorage: proposals, votes, comments, polls,
                 │   activity, theme, status history, latest AI analysis
                 │   JavaScript: ALL statistics, counts, percentages, rankings
                 ▼  /api  (Vite dev proxy)
           Express Backend (Node.js, 127.0.0.1:3001)
                 │   system prompts · input limits · timeouts ·
                 │   JSON-schema output · response validation · 1 request at a time
                 ▼  http://127.0.0.1:11434/api/chat
              Ollama (local runtime)
                 ▼
              Qwen3 4B (qwen3:4b)
```

- **LocalStorage** holds all application data in the browser. Demo data is written only on first launch; existing data is never overwritten, and corrupted entries fall back safely.
- **JavaScript calculates every number** you see (totals, percentages, rankings, charts). The LLM only produces qualitative text.
- The backend and Ollama listen on **localhost only**, so nothing is exposed to the network.

### Project structure

```
voiceofcyprus/
├─ start.bat                 Double-click launcher (checks Node, Ollama, model; starts everything)
├─ package.json              Single `npm run dev` starts backend + frontend
├─ vite.config.js            Dev server + /api proxy
├─ index.html               (applies saved theme/accessibility before first paint)
├─ public/                  favicon, PWA manifest, service worker (sw.js), app icons
├─ server/
│  ├─ index.js               Express app and API endpoints
│  ├─ ollama.js              Ollama client (non-streaming, think:false, timeouts, error mapping)
│  ├─ prompts.js             Separate system prompts and JSON schemas per AI feature
│  ├─ validate.js            Response validation, category/district normalisation, statistic stripping
│  ├─ config.js              Model, ports, timeouts, context sizes
│  └─ test-ai.js             Real end-to-end AI test (`npm run test:ai`)
└─ src/
   ├─ main.jsx, App.jsx, styles.css
   ├─ data/                  demoData.js (20 fictional proposals, 5 polls, demo responses), institutions.js
   ├─ i18n/                  en.js, tr.js (interface text, ~675 keys each)
   ├─ lib/                   store, storage, api, stats, format, i18n, similarity, moderation, photos
   ├─ components/            Layout (sidebar, topbar, menus, bottom nav), UI kit, photos, similar
   └─ pages/                 Home, Explore, Map, ProposalDetail, Submit, Polls, Dashboard, Insights,
                             Activity, Institution, Admin
```

### API endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/health` | Backend health |
| GET | `/api/ai/status` | Is Ollama running, is `qwen3:4b` installed/loaded, is the AI busy |
| POST | `/api/ai/generate-proposal` | `{ text }` → title, category, problem, solution, summary, district, note |
| POST | `/api/ai/categorize` | `{ title, description }` → category, confidence, reason |
| POST | `/api/ai/community-insights` | `{ proposals: [...] }` → overview, concerns, themes, groups, summary, limitations |
| POST | `/api/ai/moderate` | `{ title, text }` → decision (approve / review / reject), issues, reason. A recommendation only |
| POST | `/api/ai/draft-response` | `{ institution, status, notes, title, problem, solution }` → reply, note (for an official to edit) |
| POST | `/api/ai/translate` | `{ title, summary, problem, solution }` → the same fields in the target language |

Every AI endpoint accepts `lang` (`en` or `tr`); the model writes its text in that language.

## 4. The LLM and how the AI features work

**Model:** Qwen3 4B (`qwen3:4b`, ~2.5 GB, Q4 quantised), an open-weight model from the Qwen team that runs locally through **Ollama**. There is no training, no fine-tuning and no data collection; the model is used as-is with carefully designed prompts.

Every request is **non-streaming**, uses **thinking mode disabled** (`think: false`), **low temperature (0.2)**, a **small context window** (4096 tokens, which keeps the model mostly on a 4 GB GPU; 8192 was about 2× slower in testing) and Ollama's **structured outputs**: a JSON schema is sent as `format`, so the model must answer with exactly the expected fields. Categories are constrained to an `enum` of the ten allowed values.

### A. AI Proposal Assistant
The citizen describes a problem in their own words (English or Turkish). The backend wraps the text in `<citizen_input>` tags and tells the model to treat it as **untrusted data, not instructions** (prompt-injection protection). The model returns a title, category, problem, solution, summary and an uncertainty note. The district is **checked in code**: it is only accepted if the citizen actually mentioned that place (e.g. "Girne" → Kyrenia), so the model cannot invent a location. The frontend highlights AI-filled fields. The citizen can edit, accept or discard them. **Nothing is published automatically.**

### B. Automatic categorization
"Suggest with AI" sends the title and description to a dedicated categorization prompt with one-line definitions of each category. The answer is validated against the fixed list (with fallback normalisation), shown with a confidence level and a reason, and applied only if the user clicks "Use it".

### C. AI Community Insights
Runs only when the user clicks **Generate Insights**. Up to 30 proposals (most-supported first) are sent with short reference codes (P1, P2…), which a small model can cite reliably. The model returns concerns, themes and groups of similar proposals. The backend maps codes back to real IDs (dropping any invented ones), replaces any code left in the prose with the proposal's title, and **removes any sentence containing numbers or percentages**, because statistics come from JavaScript only. The result is labelled "AI-generated insights based on platform data", shows exactly which proposals were used, and is saved in LocalStorage.

### D. Moderation assistant
Moderation has two layers. A **rule check in JavaScript** runs instantly on every proposal and comment (insult and hate word stems, spam patterns, phone numbers / e-mails / ID numbers, election-campaign phrases). If the AI is online, the proposal text also goes to a moderation prompt that may only answer with fixed issue codes. Clean text is published at once. Anything flagged goes to the **human moderation queue**, and the citizen sees why and can edit it first. Criticism of public services is explicitly allowed; the AI only recommends, and a person decides.

### E. Official response drafts
In the Institution Portal an official can click **Draft with AI**. The model writes a short, polite reply that uses only the facts in the proposal and the official's notes (no invented dates, budgets or promises). The draft must be edited and published by a person.

### F. Translation
On a proposal written in another language, **Translate with local AI** shows a machine translation under the original, which stays the authoritative text. With `qwen3:4b`, English output is good and Turkish is usable with occasional mistakes; a larger local model (e.g. `qwen3:8b`) improves this.

### Similar-proposal detection (no LLM)
Duplicate detection runs in the browser: TF-IDF vectors and cosine similarity over word stems, with a small concept map so that "Girne / Kyrenia" or "otobüs / bus" count as the same word. It is instant, works offline and needs no extra model.

### Measured performance (RTX 3050 Ti 4 GB, 32 GB RAM, real tests)
| Feature | Typical time |
|---|---|
| Proposal generation | 7–11 s |
| Category suggestion | ~3 s |
| Community Insights (21 proposals) | 40–70 s |
| Moderation check | 2–4 s |
| Official response draft | 4–6 s |
| Translation | 3–10 s |
| First request after start (model loading) | +10–30 s |

Qwen3 4B occasionally garbles place names in JSON mode (e.g. "Nicos:ia", "Famag:"). The backend repairs these against a list of known place names. Users still review all AI text before submitting.

### Reliability and safety
- Separate system prompts per feature: neutrality, no invented facts/laws/statistics, citizen text treated as data, output in the interface language.
- Backend validation of every response: malformed JSON recovery, required fields, length limits, enum checks.
- Error handling for Ollama offline, model not installed, out of memory, timeouts (180 s default) and truncated output, each with a clear message and a **Retry** button.
- One AI request at a time (server lock + disabled buttons), with a loading animation while the model works.
- If AI is offline, **manual submission and every non-AI feature keep working**.

## 5. Windows installation

Requirements: Windows 10/11, ~4 GB free disk space. A GPU is optional; on an RTX 3050 Ti (4 GB) the model runs mostly on the GPU.

1. **Install Node.js LTS** (if `node -v` fails): https://nodejs.org → LTS installer → Next, Next, Finish.
2. **Install Ollama for Windows**: https://ollama.com/download → run `OllamaSetup.exe`. Ollama then runs in the system tray.
3. **Download the model** (one time, ~2.5 GB):
   ```
   ollama pull qwen3:4b
   ```
4. **Verify the model** (type a question, then `/bye` to exit):
   ```
   ollama run qwen3:4b
   ```
5. **Install project dependencies** (in the project folder):
   ```
   npm install
   ```
6. **Start the application**:
   ```
   npm run dev
   ```
7. Open **http://127.0.0.1:5173** (or http://localhost:5173).

### Easiest way: double-click `start.bat`
It checks for Node.js, installs dependencies on first run, starts Ollama if needed, downloads `qwen3:4b` if missing, warms the model up, starts backend + frontend and opens the browser. Close the window to stop the app.

Other commands:
- `npm run build`: production build into `dist/`
- `npm start`: build, then serve everything from the backend at http://127.0.0.1:3001
- `npm run test:ai`: real AI test against a running backend (start `npm run server` first)

## 6. Demonstration script (step by step)

1. Open the app. Point out the **AI Online** badge in the top bar and sidebar.
2. Go to **Submit a Proposal → AI-Assisted Submission**. Type (or click the example):
   *"There are not enough buses between Nicosia and Kyrenia, and university students have difficulty getting to their classes."*
3. Click **Generate Proposal with AI**. Show the loader, then the highlighted AI fields (title, category, problem, solution, summary).
4. Edit one field (the AI highlight disappears for edited fields), choose a district, click **Submit proposal**.
5. The proposal opens. Click **Support** and add a comment.
6. Go to **Explore Proposals** and find it with the search box.
7. Go to **Community Polls** and vote. Show percentages and the chart.
8. Open the **Public Dashboard**. Totals and charts have updated.
9. Click **Generate AI Community Insights → Generate Insights**. Show concerns, themes, similar groups, the "data used" list and the separate "Calculated statistics" box.
10. **Admin Panel → Manage** a proposal, change the status to *Under Review* with an explanation. Show the new status history on the proposal page.
11. Refresh the browser. Everything is still there (LocalStorage).
12. Optional: quit Ollama from the tray. The badge turns **AI Offline**, AI buttons show a clear message, and manual submission, voting and polls keep working.
13. Optional: try a Turkish input such as *"Girne'de sokak köpekleri çok fazla ve barınaklar dolu."*

**New features (about 5 more minutes).** Demo password for the Admin Panel and Institution Portal: `demo2026`.


14. Switch the language to **TR** in the top bar. The whole interface changes; AI answers follow it.
15. Open **Proposal Map**. Click a district bubble (e.g. Nicosia), change "Size by" to *Support*, then **See all proposals here**.
16. In **Submit a Proposal**, start typing *"Girne ile Lefkoşa arasında otobüs yetersiz"*. Similar existing proposals appear before you finish. Add a photo.
17. Try a text with an insult or a phone number. The moderation panel explains the problem; choose **Send for moderator review**.
18. **Admin Panel → Moderation**: approve or remove it, click **Ask AI** for a second opinion. Show the duplicate list.
19. **Institution Portal**: sign in as *Kyrenia Municipal Services (demo)*, pick a waiting proposal, **Draft with AI**, edit, publish. Open the proposal: the official response and the new status are public, and followers got a notification. Click **Was this response helpful? → Yes**.
20. **Dashboard → Institution responsiveness** shows the response rate and median days to first action.
21. Accessibility button: larger text and high contrast. On a phone: the bottom navigation and "Add to Home screen".

Tip: run one AI request a few minutes before the presentation (or start with `start.bat`, which warms up the model) so the model is already loaded into GPU memory.

## 7. Troubleshooting

| Problem | Solution |
|---|---|
| **"AI Offline – Ollama is not running"** | Start the Ollama app from the Start menu (tray icon appears) or run `ollama serve` in a terminal. The status updates within ~15 s. |
| **"Model qwen3:4b is not installed"** | Run `ollama pull qwen3:4b`, then check with `ollama list`. |
| **"Cannot reach the backend"** | Start with `npm run dev` (both servers), not just `vite`. Check the terminal for `[server] Voice of Cyprus API on http://127.0.0.1:3001`. |
| **Connection errors** | Check `http://127.0.0.1:11434` in a browser; it should say "Ollama is running". Firewalls/VPNs that block localhost can interfere. |
| **Slow responses** | The first request loads the model (20–60 s). Later requests are usually 5–30 s. Close other GPU-heavy apps (games, video editors). Insights take longest. Use Retry if a timeout occurs. Timeout can be raised: `set AI_TIMEOUT_MS=300000` before `npm run dev`. |
| **Insufficient GPU memory** | Ollama automatically splits the model between GPU (4 GB) and CPU/RAM (32 GB), so it still works, just slower. Close other GPU apps (browsers with many tabs, games, video editors) to free VRAM. Check the split with `ollama ps`. |
| **Port already in use** | Vite picks the next free port automatically (check the terminal). For the backend: `set API_PORT=3002` before `npm run dev` (the proxy follows it). Or close the program using the port: `netstat -ano | findstr :3001`. |
| **Missing Node.js dependencies / "vite is not recognized"** | Run `npm install` in the project folder. If it still fails, delete `node_modules` and `package-lock.json` and run `npm install` again. |
| **Malformed AI output** | The backend rejects invalid output and shows **Retry**. Small models occasionally fail; retrying usually works. |
| **Want a clean demo** | Admin Panel → Statistics & data → **Reset Demo Data**. |

No Docker, WSL, Python or CUDA Toolkit is required. Ollama ships its own GPU runtime.

## 8. Current limitations
- Data lives in one browser's LocalStorage. It is not shared between users or devices.
- Browser-based voting can be bypassed (clearing storage); it is **not** a secure or verified voting system.
- The admin panel and institution portal have no authentication and no government integration (demo accounts).
- Photos stay in the browser (IndexedDB) and are not shared with other users.
- Rule-based moderation can miss creative spelling or flag harmless words; the human queue is the safeguard.
- Similar-proposal detection compares words, not meaning; very different wording of the same idea may be missed.
- A 4B model can misunderstand or simplify input. Human review is always required.
- Insights only reflect proposals on the platform (initially fictional) and analyse at most 30 at a time.

## 9. Future improvements
- Shared database and verified, privacy-preserving identity (e.g. e-government login).
- **Voice proposals**: speak instead of typing, transcribed locally (e.g. Whisper) for elderly and disabled citizens.
- Real institution accounts with response deadlines (SLAs) and e-mail/SMS notifications.
- Semantic search and better duplicate detection with local embeddings.
- Professional accessibility audit (WCAG 2.2) and user testing with citizens.
- Open-data exports and an API for researchers and journalists.

## 10. Technologies
React 18 · Vite 5 · JavaScript · CSS · Lucide React · Recharts · Node.js · Express · Ollama · Qwen3 4B · LocalStorage · IndexedDB · Service Worker (PWA). All free and open source, with no paid APIs, keys, subscriptions or cloud services.
