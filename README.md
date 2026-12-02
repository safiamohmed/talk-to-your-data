<div align="center">

# Talk-to-Your-Data Analyst Agent

**Ask your database in Arabic or English. Get a number, a chart, the SQL and the period back.**

![n8n](https://img.shields.io/badge/n8n-workflows-EA4B71?logo=n8n&logoColor=white)
![Gemini](https://img.shields.io/badge/Gemini-2.5%20flash-4285F4?logo=google&logoColor=white)
![Postgres](https://img.shields.io/badge/Postgres-Supabase-3ECF8E?logo=supabase&logoColor=white)
![Slack](https://img.shields.io/badge/Slack-weekly%20digest-4A154B?logo=slack&logoColor=white)
![License](https://img.shields.io/badge/license-MIT-green)

</div>

> A manager types: **"إيه أعلى 5 منتجات مبيعًا في 2026؟"**
> The agent writes safe SQL, a guard checks it, the query runs read-only, and the answer comes back with a chart, the exact SQL and the data period. Every question is logged. Every Monday a KPI digest lands in Slack.

## Why this project

| Problem | What this project does |
|---------|------------------------|
| Managers wait for an analyst to run a query | They ask in plain Arabic or English |
| LLMs invent numbers | Every number comes from the database through one tool. The prompt forbids guessing |
| LLM-written SQL is dangerous | A guard allows one SELECT on 3 views only, plus a read-only database user |
| "How do you know it is right?" | Every answer shows the executed SQL, the period and the row count |
| "Who asked what?" | `audit_log` stores question, SQL, status, row count and latency |

## Architecture

Four n8n workflows, about 40 nodes, on Postgres / Supabase.

| # | Workflow | Trigger | Job |
|---|----------|---------|-----|
| 1 | Agent & Interface | Chat (+ optional Slack) | AI Agent, per-conversation memory, one tool that calls workflow 2 |
| 2 | SQL & Guard | Called by workflow 1 | Write SQL, guard, run read-only, retry up to 3 times, write audit |
| 3 | Results & Charts | Called by workflow 2 | QuickChart chart and a 2 to 4 sentence summary in the user's language |
| 4 | Digest & Audit | Mondays 08:00 Cairo | Weekly KPIs, 8-week trend chart, run-quality line, posted to Slack |

Full diagram and data contract: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Features

- Egyptian Arabic and English questions, answered in the same language
- Follow-ups work ("ونفس الحاجة للربع اللي فات؟") thanks to a 12-message memory window
- Self-healing SQL: errors go back to the model, up to 3 attempts
- Three safety layers: 3 views without personal data, the guard, a read-only DB user
- Charts with Arabic titles (QuickChart, Chart.js v4)
- Weekly Slack digest with a warning when revenue drops more than 20% under the 4-week average
- Free stack: Gemini free tier, Supabase free tier

## Repository layout

```
talk-to-your-data/
├── README.md
├── LICENSE
├── .gitignore
├── sql/
│   ├── 01-schema.sql          tables, 3 views, audit_log
│   ├── 02-seed-data.sql       24 months of sample data (Dec 2024 - Nov 2026)
│   ├── 03-readonly-role.sql   analyst_ro user (change the password first)
│   └── 04-verify.sql          sanity checks
├── workflows/
│   ├── 1-agent-and-interface.json
│   ├── 2-sql-and-guard.json
│   ├── 3-results-and-charts.json
│   └── 4-digest-and-audit.json
├── tests/
│   ├── TEST-PLAN.md           15 tests
│   ├── guard.js + guard-test.js   offline guard tests (node)
│   └── wf3-sample-input.json
└── docs/
    ├── ARCHITECTURE.md
    └── SETUP-AR.txt           Arabic step-by-step setup
```

## Quick start

1. **Database**: create a Supabase project, then run `sql/01` to `sql/04` in the SQL Editor, in order. Change the password in `03-readonly-role.sql` first.
2. **Credentials in n8n** (names matter): `TTD Postgres`, `TTD Postgres Read-Only`, `TTD Gemini`, `TTD Slack`.
3. **Import** the workflows in this order: 3, 2, 1, 4.
4. **Wire** the two links by hand: workflow 1 `Query Data` tool picks `2 - SQL & Guard`; workflow 2 `Format Answer (WF3)` picks `3 - Results & Charts`.
5. **Slack**: pick the channel in workflow 4.
6. **Activate** workflows 1 and 4, open the chat and ask a question.

Detailed steps in Arabic: [docs/SETUP-AR.txt](docs/SETUP-AR.txt).

## Sample data

900 customers in 12 cities, 120 products in 6 categories, 7,746 orders, 15,492 order items, 4 sales channels, Nov and Dec peak, Jan and Feb quiet. Generated deterministically, no real people.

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

Runs 13 guard cases offline. The full 15-test plan for n8n is in [tests/TEST-PLAN.md](tests/TEST-PLAN.md).

## Tech stack

n8n, Google Gemini 2.5 flash, PostgreSQL / Supabase, QuickChart, Slack API.

## Security notes

- Never commit API keys, tokens or database passwords. They live only in n8n credentials. The workflow JSONs contain `REPLACE_ME` placeholders only.
- Change the `analyst_ro` password before running `03-readonly-role.sql`.

## Team

Add your names here.

## License

MIT, see [LICENSE](LICENSE).
