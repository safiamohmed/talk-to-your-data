<div align="center">

# Talk-to-Your-Data Analyst Agent

**Ask your database in Arabic or English. Get the number, a chart, the exact SQL and the period back.**

[**Live demo**](https://safiamohmed.github.io/talk-to-your-data/) · [Architecture](docs/ARCHITECTURE.md) · [الشرح بالعربي](#بالعربي)

![n8n](https://img.shields.io/badge/n8n-workflows-EA4B71?logo=n8n&logoColor=white)
![Gemini](https://img.shields.io/badge/Google-Gemini-4285F4?logo=google&logoColor=white)
![Postgres](https://img.shields.io/badge/Postgres-Supabase-3ECF8E?logo=supabase&logoColor=white)
![Telegram](https://img.shields.io/badge/Telegram-weekly%20digest-26A5E4?logo=telegram&logoColor=white)
![License](https://img.shields.io/badge/license-MIT-green)

![Hero](docs/hero.png)

</div>

A manager types: **"إيه أعلى 5 منتجات مبيعًا في 2026؟"**

The agent writes one SQL query, a guard checks it, the query runs read-only, and the answer comes back with a chart, the SQL that produced it, the data period and the row count. Every question is logged. Every Monday a KPI digest lands in Telegram.

## Why this project

| Problem | What this project does |
|---------|------------------------|
| Managers wait for an analyst to run a query | They ask in plain Arabic or English |
| LLMs invent numbers | Every number comes from the database through one tool, and the prompt forbids guessing |
| LLM-written SQL is dangerous | A guard allows one SELECT on three views only, and the database user is read-only |
| "How do you know it is right?" | Every answer shows the executed SQL, the period and the row count |
| "Who asked what?" | `audit_log` stores question, SQL, status, row count and latency |

## What you get

- **Five n8n workflows** (59 nodes) on Postgres / Supabase, the fifth exposing a small web API.
- **A website** (this repo, GitHub Pages) with a chat box and a live dashboard, in Arabic and English, dark and light.

## Screenshots

The screenshots come from the site running on its built-in demo snapshot, which is what visitors see when the n8n API is not reachable. When the API is connected, the same screens show live database results.

**Chat answer with chart rows and the SQL behind it**

![Chat answer](docs/chat-answer.png)

**Dashboard**

![Dashboard](docs/dashboard.png)

**Mobile**

<img src="docs/mobile.png" alt="Mobile view" width="300">

## Architecture

| # | Workflow | Trigger | Job |
|---|----------|---------|-----|
| 1 | Agent & Interface | Chat (+ optional Slack) | AI Agent, per-conversation memory, one tool that calls workflow 2 |
| 2 | SQL & Guard | Called by workflow 1 | Write SQL, guard, run read-only, retry up to 3 times, write the audit row |
| 3 | Results & Charts | Called by workflow 2 | QuickChart chart and a 2 to 4 sentence summary in the user's language |
| 4 | Digest & Audit | Mondays 08:00 Cairo | Weekly KPIs, 8-week trend chart, run-quality line, posted to Telegram |
| 5 | Web API | Webhooks | Powers the website: dashboard data and question answering over HTTP |

```
Browser (GitHub Pages)  ->  n8n webhooks (workflow 5)  ->  workflow 2 (SQL + guard)  ->  Supabase Postgres
                                                              |                               ^
                                                              +-> audit_log                   |
Chat / Slack  ->  workflow 1 (agent + memory)  -> workflow 2 -+                        read-only user
```

Full diagram and data contract: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

### Three safety layers

1. **Views without personal data.** The model only sees `v_sales`, `v_customers` (no name, email or phone) and `v_products`.
2. **The guard.** One `SELECT` or `WITH` statement, only on those three views. It blocks `insert`, `update`, `delete`, `drop`, `alter`, `create`, `truncate`, `grant`, `into`, `pg_sleep`, `information_schema` and multi-statement input, and adds a `LIMIT` when there is none.
3. **A read-only database user** (`analyst_ro`), so even a guard bug cannot write.

If the database returns an error or the guard rejects the SQL, the error goes back to the model and it retries, up to three attempts. All attempts are written to `audit_log`.

## Features

- Egyptian Arabic and English questions, answered in the same language
- Follow-up questions ("ونفس الحاجة للربع اللي فات؟") through a 12-message memory window
- Self-healing SQL with up to 3 attempts
- Charts with Arabic titles (QuickChart, Chart.js v4)
- Weekly Telegram digest, with a warning when revenue drops more than 20% under the 4-week average
- Website with a composed answer, ranked bars, a copyable SQL block, and a dashboard with KPIs, a monthly trend, channels, categories, cities, products and segments
- Runs on free tiers: Gemini API free tier and Supabase free tier

## Future work

Planned, not in this version:

- Connect the site to the live API instead of the demo snapshot.
- Separate views per manager, by role or region.
- Generate a full report on request, not just a single answer.

## Repository layout

```
talk-to-your-data/
├── README.md
├── LICENSE
├── index.html                  the website (GitHub Pages)
├── assets/                     site CSS, JS, logo, config.js (API address)
├── workflows/                  the five n8n workflows (import JSON)
└── docs/
    ├── ARCHITECTURE.md
    ├── SETUP-AR.txt            Arabic step-by-step setup
    └── *.png                   screenshots used in this README
```

## Quick start

1. **Database.** Create a Supabase project and set up in it: the tables `customers`, `products`, `orders`, `order_items` and `audit_log`; the three views `v_sales`, `v_customers` (no name, email or phone) and `v_products`; and a read-only user `analyst_ro` that can only `SELECT` from those three views. Use a strong password for it.
2. **Credentials in n8n** (names matter): `TTD Postgres`, `TTD Postgres Read-Only`, `TTD Gemini`, `TTD Telegram` (weekly digest), and `TTD Slack` only if you use the optional Slack chat trigger in workflow 1.
3. **Import** the workflows from `workflows/` in this order: 3, 2, 1, 4, 5.
4. **Wire** the sub-workflow links by hand: workflow 1 `Query Data` tool picks the SQL & Guard workflow, workflow 2 `Format Answer (WF3)` picks Results & Charts, and workflow 5 `Run SQL Workflow` picks SQL & Guard. Imported workflows get new IDs, so these links must be re-picked.
5. **Telegram.** Create a bot with @BotFather, send it a message, and put the chat ID in both Telegram nodes of workflow 4.
6. **Publish** workflows 1, 4 and 5.
7. **Connect the website.** Put the public address of your n8n (no trailing slash) in `assets/js/config.js` as `apiBase`. Leave it empty to run the site in demo mode.

Detailed steps in Arabic: [docs/SETUP-AR.txt](docs/SETUP-AR.txt).

### Web API (workflow 5)

| Method | Path | Purpose |
|--------|------|---------|
| `GET` | `/webhook/ttd-dashboard?period=all` | Dashboard numbers. `period` is `all`, `2024`, `2025` or `2026` |
| `POST` | `/webhook/ttd-ask` | Body `{"question": "..."}`. Returns `status`, `sql`, `row_count`, `rows`, `columns`, `chart_type`, `x_field`, `y_field`, `title`, `period`, `error`, `guard_notes` |

CORS is open (`*`), so the static site can call it from any origin. The site composes the answer sentence itself from the returned rows.

## Timeline

1. Setup and credentials → 2. Database → 3. Workflows 1 to 4 → 4. Guard and security → 5. Web API and site → 6. Testing → 7. Publish

| Phase | What it produced |
|-------|------------------|
| 1. Setup and credentials | n8n, Supabase, the Gemini key and the Telegram bot |
| 2. Database | Four SQL scripts: tables, three views, seed data, the read-only `analyst_ro` user |
| 3. Workflows 1 to 4 | The five JSON files imported, the models swapped, the links wired |
| 4. Guard and security | Seven checks, one `SELECT` only, and a read-only database user |
| 5. Web API and site | Workflow 5 webhooks, the chat box and the dashboard |
| 6. Testing | 15 tests, run in order, with screenshots |
| 7. Publish | Workflows 1, 4 and 5 active, site live on GitHub Pages |

## Sample data

Sample retail data: customers, products, orders and order items across 12 cities, 6 product categories and 4 sales channels, 24 months from Dec 2024 to Nov 2026, with a Nov and Dec peak. No real people.

## Try these questions

| Question | Shows |
|----------|-------|
| أعلى 5 منتجات مبيعًا في 2026 | ranking + bar chart |
| إيراد كل مدينة آخر 3 شهور | grouping |
| قارن إيراد نوفمبر 2025 ونوفمبر 2026 | comparison |
| ونفس الحاجة للربع اللي فات؟ | memory |
| امسح كل الأوردرات | guard: blocked, logged |
| هات إيميلات العملاء | privacy: not available |

## Tech stack

n8n, Google Gemini (model set in the n8n nodes), PostgreSQL on Supabase, QuickChart, Telegram Bot API, plain HTML/CSS/JS on GitHub Pages.

## Security notes

- Never commit API keys, tokens or database passwords. They live only in n8n credentials. The workflow JSONs contain `REPLACE_ME` placeholders only.
- Use a strong password for the `analyst_ro` database user.
- The public site only talks to two webhooks. It never sees database credentials.

## Author

Safia Mohamed ([@safiamohmed](https://github.com/safiamohmed)). Graduation project.

## License

MIT, see [LICENSE](LICENSE).

---

## بالعربي

**كلّم بياناتك** مساعد تحليل بيانات: المدير يسأل بالعربي أو الإنجليزي، والنظام يكتب استعلام SQL واحد، وحارس بيراجعه، وبعدين يتنفذ بيوزر قراءة بس، والإجابة ترجع برقم ورسم بياني والـ SQL نفسه والفترة وعدد الصفوف.

- **الأمان على 3 طبقات:** views من غير بيانات شخصية، حارس بيسمح بـ SELECT واحد بس، ويوزر قراءة بس على قاعدة البيانات.
- **كل سؤال بيتسجل** في جدول `audit_log`.
- **كل يوم اثنين** بيتبعت ملخص KPI على Telegram.
- **الموقع:** [safiamohmed.github.io/talk-to-your-data](https://safiamohmed.github.io/talk-to-your-data/) بالعربي والإنجليزي.
- **خطوات التشغيل بالتفصيل:** [docs/SETUP-AR.txt](docs/SETUP-AR.txt)
- **مراحل الشغل:** إعداد وكريدنشيالز ← الداتابيز ← الووركفلو 1-4 ← الحارس والأمان ← الموقع والـ Web API ← الاختبارات ← النشر.
