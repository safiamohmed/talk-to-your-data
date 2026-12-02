
# Architecture

## Request chain

```mermaid
flowchart TD
    U[Manager asks in chat, Arabic or English] --> W1
    subgraph W1[1 - Agent and Interface]
      CT[Chat Trigger] --> AG[AI Agent + Gemini]
      MEM[Simple Memory, 12 messages] --> AG
      AG --> TOOL[Query Data tool]
    end
    TOOL -->|question| W2
    subgraph W2[2 - SQL and Guard]
      LS[Load Schema] --> BP[Build Prompt] --> SQL[Write SQL, Gemini, temp 0]
      SQL --> G{Guard SQL}
      G -->|valid| RUN[Run Read-Only Query]
      G -->|violation| RB[Retry or Block]
      RUN -->|db error| RB
      RB -->|attempt < 3| BP
      RUN --> LOG[Log Audit]
      RB -->|attempt = 3| LOG
      LOG --> AUD[(audit_log)]
    end
    LOG -->|result_json| W3
    subgraph W3[3 - Results and Charts]
      HD{Has data?} -->|yes| CH[Build Chart, QuickChart v4] --> SUM[Summarize] --> CA[Compose Answer]
      HD -->|no| EE[Explain Empty]
    end
    CA --> U
    EE --> U
    subgraph W4[4 - Digest and Audit, Mondays 08:00 Cairo]
      SCH[Schedule] --> KPI[KPI + Audit + Trend queries] --> BD[Build Digest] --> SL[Slack]
    end
```

## Data contract

| Hop | Payload |
|-----|---------|
| WF1 to WF2 | `question` (string) |
| WF2 to WF3 | `result_json` (string): `question, status, sql, row_count, rows, columns, chart_type, x_field, y_field, title, period, error, guard_notes` |
| WF3 to WF1 | `ok, answer, chart_url, chart_used, sql, question, period, row_count, rows_preview, error` |

## Safety layers

1. The prompt only knows 3 views: `v_sales`, `v_customers`, `v_products`. The views contain no name, email or phone.
2. `Guard SQL` allows one SELECT/WITH statement, only on those views (or CTEs), blocks write keywords, dangerous functions and personal columns, and forces a LIMIT (default 500, max 1000).
3. `Run Read-Only Query` can use the `analyst_ro` user: SELECT on the 3 views only, read-only transactions, 15 s timeout.

Every question, SQL, status, row count and latency is written to `audit_log`.

## Retry loop

A guard violation or database error goes back into the prompt as feedback. The model gets up to 3 attempts. After that the user sees a polite refusal and all attempts are in `audit_log`.
