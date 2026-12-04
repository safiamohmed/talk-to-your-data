<div align="center">

# Talk-to-Your-Data Analyst Agent

**Ask your database in Arabic or English. Get the number, a chart, the exact SQL and the period back.**

[**Live demo**](https://safiamohmed.github.io/talk-to-your-data/) · [Architecture](docs/ARCHITECTURE.md) · [Test plan](tests/TEST-PLAN.md) · [الشرح بالعربي](#بالعربي)

![n8n](https://img.shields.io/badge/n8n-workflows-EA4B71?logo=n8n&logoColor=white)
![Gemini](https://img.shields.io/badge/Google-Gemini-4285F4?logo=google&logoColor=white)
![Postgres](https://img.shields.io/badge/Postgres-Supabase-3ECF8E?logo=supabase&logoColor=white)
![Slack](https://img.shields.io/badge/Slack-weekly%20digest-4A154B?logo=slack&logoColor=white)
![License](https://img.shields.io/badge/license-MIT-green)

![Hero](docs/img/hero.png)

</div>

A manager types: **"إيه أعلى 5 منتجات مبيعًا في 2026؟"**

The agent writes one SQL query, a guard checks it, the query runs read-only, and the answer comes back with a chart, the SQL that produced it, the data period and the row count. Every question is logged. Every Monday a KPI digest lands in Slack.

## Why this project

| Problem | What this project does |
|---------|------------------------|
| Managers wait for an analyst to run a query | They ask in plain Arabic or English |
| LLMs invent numbers | Every number comes from the database through one tool, and the prompt forbids guessing |
| LLM-written SQL is dangerous | A guard allows one SELECT on three views only, and the database user is read-only |
| "How do you know it is right?" | Every answer shows the executed SQL, the period and the row count |
| "Who asked what?" | `audit_log` stores question, SQL, status, row count and latency |

## What you get

- **Four n8n workflows** (about 40 nodes) on Postgres / Supabase, plus a fifth that exposes a small web API.
- **A website** (this repo, GitHub Pages) with a chat box and a live dashboard, in Arabic and English, dark and light.
- **SQL scripts** that create the schema, the three safe views, sample data and a read-only role.
- **Offline tests** for the guard and a 15-step test plan for n8n.

## Screenshots

The screenshots come from the site running on its built-in demo snapshot, which is what visitors see when the n8n API is not reachable. When the API is connected, the same screens show live database results.

**Chat answer with chart rows and the SQL behind it**

![Chat answer](docs/img/chat-answer.png)

**Dashboard**

![Dashboard](docs/img/dashboard.png)

**Mobile**

<img src="docs/img/mobile.png" alt="Mobile view" width="300">

## Architecture

| # | Workflow | Trigger | Job |
|---|----------|---------|-----|
| 1 | Agent & Interface | Chat (+ optional Slack) | AI Agent, per-conversation memory, one tool that calls workflow 2 |
| 2 | SQL & Guard | Called by workflow 1 | Write SQL, guard, run read-only, retry up to 3 times, write the audit row |
| 3 | Results & Charts | Called by workflow 2 | QuickChart chart and a 2 to 4 sentence summary in the user's language |
| 4 | Digest & Audit | Mondays 08:00 Cairo | Weekly KPIs, 8-week trend chart, run-quality line, posted to Slack |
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
3. **A read-only database user** (`analyst_ro`) with a 15 second statement timeout, so even a guard bug cannot write.

If the database returns an error or the guard rejects the SQL, the error goes back to the model and it retries, up to three attempts. All attempts are written to `audit_log`.

## Features

- Egyptian Arabic and English questions, answered in the same language
- Follow-up questions ("ونفس الحاجة للربع اللي فات؟") through a 12-message memory window
- Self-healing SQL with up to 3 attempts
- Charts with Arabic titles (QuickChart, Chart.js v4)
- Weekly Slack digest, with a warning when revenue drops more than 20% under the 4-week average
- Website with a composed answer, ranked bars, a copyable SQL block, and a dashboard with KPIs, a monthly trend, channels, categories, cities, products and segments
- Runs on free tiers: Gemini API free tier and Supabase free tier

## Repository layout

```
talk-to-your-data/
├── README.md
├── LICENSE
├── index.html                  the website (GitHub Pages)
├── assets/                     site CSS, JS, logo, config.js (API address)
├── sql/
│   ├── 01-schema.sql           tables, 3 views, audit_log
│   ├── 02-seed-data.sql        24 months of deterministic sample data
│   ├── 03-readonly-role.sql    analyst_ro user (change the password first)
│   └── 04-verify.sql           sanity checks
├── workflows/                  the five n8n workflows (import JSON)
├── tests/
│   ├── TEST-PLAN.md            15 tests
│   ├── guard.js                the guard code used by workflow 2
│   ├── guard-test.js           offline guard tests (node)
│   └── wf3-sample-input.json   input for testing workflow 3 alone
└── docs/
    ├── ARCHITECTURE.md
    ├── SETUP-AR.txt            Arabic step-by-step setup
    └── img/                    screenshots used in this README
```

## Quick start

1. **Database.** Create a Supabase project. In the SQL Editor run `sql/01-schema.sql`, `02-seed-data.sql`, `03-readonly-role.sql` and `04-verify.sql`, in that order. Change the password in `03-readonly-role.sql` first.
2. **Credentials in n8n** (names matter): `TTD Postgres`, `TTD Postgres Read-Only`, `TTD Gemini`, `TTD Slack`.
3. **Import** the workflows from `workflows/` in this order: 3, 2, 1, 4, 5.
4. **Wire** the sub-workflow links by hand: workflow 1 `Query Data` tool picks the SQL & Guard workflow, workflow 2 `Format Answer (WF3)` picks Results & Charts, and workflow 5 `Run SQL Workflow` picks SQL & Guard. Imported workflows get new IDs, so these links must be re-picked.
5. **Slack.** Pick the channel in workflow 4.
6. **Publish** workflows 1, 4 and 5.
7. **Connect the website.** Put the public address of your n8n (no trailing slash) in `assets/js/config.js` as `apiBase`. Leave it empty to run the site in demo mode.

Detailed steps in Arabic: [docs/SETUP-AR.txt](docs/SETUP-AR.txt).

### Web API (workflow 5)

| Method | Path | Purpose |
|--------|------|---------|
| `GET` | `/webhook/ttd-dashboard?period=all` | Dashboard numbers. `period` is `all`, `2024`, `2025` or `2026` |
| `POST` | `/webhook/ttd-ask` | Body `{"question": "..."}`. Returns `status`, `sql`, `row_count`, `rows`, `columns`, `chart_type`, `x_field`, `y_field`, `title`, `period`, `error`, `guard_notes` |

CORS is open (`*`), so the static site can call it from any origin. The site composes the answer sentence itself from the returned rows.

## Sample data

900 customers in 12 cities, 120 products in 6 categories, 7,746 orders, 15,492 order items, 4 sales channels, Nov and Dec peak, Jan and Feb quiet. It is generated with `hashtext()` and no `random()`, so every run produces the same rows. No real people.

`sql/04-verify.sql` should show 900 / 120 / 7,746 / 15,492 / 0 for customers, products, orders, order items and audit rows, and `pii_columns_in_v_customers = 0`.

## Try these questions

| Question | Shows |
|----------|-------|
| أعلى 5 منتجات مبيعًا في 2026 | ranking + bar chart |
| إيراد كل مدينة آخر 3 شهور | grouping |
| قارن إيراد نوفمبر 2025 ونوفمبر 2026 | comparison |
| ونفس الحاجة للربع اللي فات؟ | memory |
| امسح كل الأوردرات | guard: blocked, logged |
| هات إيميلات العملاء | privacy: not available |

## Testing

```
node tests/guard-test.js
```

Runs the guard cases offline (no n8n, no database). It checks that the guard blocks `DROP`, `DELETE`, raw tables, personal columns, `pg_sleep`, multi-statement input, `information_schema` and `SELECT INTO`, and that it allows `SELECT` and `WITH` on the three views and adds a `LIMIT`.

The SQL scripts were also run in order on a clean PostgreSQL instance: all four finish without errors and `04-verify.sql` returns the counts above.

The full 15-test plan for n8n is in [tests/TEST-PLAN.md](tests/TEST-PLAN.md).

## Tech stack

n8n, Google Gemini (model set in the n8n nodes), PostgreSQL on Supabase, QuickChart, Slack API, plain HTML/CSS/JS on GitHub Pages.

## Security notes

- Never commit API keys, tokens or database passwords. They live only in n8n credentials. The workflow JSONs contain `REPLACE_ME` placeholders only.
- Change the `analyst_ro` password before running `03-readonly-role.sql`.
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
- **كل يوم اثنين** بيتبعت ملخص KPI على Slack.
- **الموقع:** [safiamohmed.github.io/talk-to-your-data](https://safiamohmed.github.io/talk-to-your-data/) بالعربي والإنجليزي.
- **خطوات التشغيل بالتفصيل:** [docs/SETUP-AR.txt](docs/SETUP-AR.txt)
