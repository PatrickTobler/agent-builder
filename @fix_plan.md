# Agent Builder — Implementation Plan (TDD)

> **Approach**: Test-Driven Development. Write tests FIRST, then implement until tests pass.
> Each phase: write tests → run tests (they fail) → implement → run tests (they pass).

## Phase 1: Project Setup & Test Infrastructure
> Foundation: Next.js project, database, testing framework.

- [x] **1.1** Initialize Next.js 15 project with TypeScript, Tailwind CSS v4, App Router
- [x] **1.2** Install dependencies: `prisma`, `@prisma/client`, `inboundemail`, `vitest`, `@testing-library/react`, `@testing-library/jest-dom`, `msw`
- [ ] **1.3** Configure Vitest for Next.js (vitest.config.ts, test setup files)
- [ ] **1.4** Create Prisma schema with all models: Agent, McpServer, Skill, AgentMcpServer, AgentSkill, ExecutionLog
- [ ] **1.5** Run `prisma generate` and `prisma db push` to create SQLite database
- [ ] **1.6** Create Prisma client singleton (`src/lib/prisma.ts`) with test helper that uses test DB
- [ ] **1.7** Create `.env` and `.env.test` files
- [ ] **1.8** Create test utilities: DB seeding helpers, API route test helpers, cleanup between tests
- [ ] **1.9** Create `CLAUDE.md` with project-specific instructions
- [ ] **1.10** Verify setup: run `npx vitest run` — should find 0 tests and exit cleanly

---

## Phase 2: API Routes — Agents (TDD)
> Tests first for all agent CRUD operations.

- [ ] **2.1** Write tests: `src/__tests__/api/agents.test.ts`
  - POST /api/agents — creates agent, validates required fields, rejects duplicate email
  - GET /api/agents — returns list, includes relations
  - GET /api/agents/[id] — returns single agent with MCP servers and skills
  - PUT /api/agents/[id] — updates fields, validates email uniqueness
  - DELETE /api/agents/[id] — deletes agent and cascades
- [ ] **2.2** Implement `src/app/api/agents/route.ts` (GET, POST)
- [ ] **2.3** Implement `src/app/api/agents/[id]/route.ts` (GET, PUT, DELETE)
- [ ] **2.4** Run tests → all pass

---

## Phase 3: API Routes — MCP Servers & Skills (TDD)
> Tests first for MCP server and skill management.

- [ ] **3.1** Write tests: `src/__tests__/api/mcp-servers.test.ts`
  - CRUD operations for MCP servers
  - Validates type-specific required fields (command for stdio, url for http)
- [ ] **3.2** Write tests: `src/__tests__/api/skills.test.ts`
  - CRUD operations for skills
  - Validates required fields (name, content)
- [ ] **3.3** Implement `src/app/api/mcp-servers/route.ts` and `src/app/api/mcp-servers/[id]/route.ts`
- [ ] **3.4** Implement `src/app/api/skills/route.ts` and `src/app/api/skills/[id]/route.ts`
- [ ] **3.5** Run tests → all pass

---

## Phase 4: API Routes — Agent Config Toggles (TDD)
> Tests for toggling MCP servers and skills per agent.

- [ ] **4.1** Write tests: `src/__tests__/api/agent-config.test.ts`
  - PUT /api/agents/[id]/mcp-servers — enable/disable MCP server for agent
  - PUT /api/agents/[id]/skills — enable/disable skill for agent
  - Cannot enable non-existent MCP server or skill
  - GET agent returns correct enabled/disabled state
- [ ] **4.2** Implement toggle routes
- [ ] **4.3** Run tests → all pass

---

## Phase 5: Python Agent Runner (TDD)
> Tests for the agent execution pipeline.

- [ ] **5.1** Create `agent-runner/` directory with `requirements.txt` and `run.py` skeleton
- [ ] **5.2** Write tests: `src/__tests__/lib/agent-runner.test.ts`
  - Spawns Python process with correct args
  - Parses JSON line output correctly
  - Handles process errors and timeouts
  - Assembles system prompt correctly (base + custom + skills)
  - Assembles MCP server config correctly
- [ ] **5.3** Write Python tests: `agent-runner/test_run.py`
  - CLI arg parsing works
  - System prompt assembly is correct
  - MCP config dict construction is correct
  - JSON line output format is valid
- [ ] **5.4** Implement `agent-runner/run.py`
- [ ] **5.5** Implement `src/lib/agent-runner.ts` — spawn subprocess, parse JSON lines, return ReadableStream
- [ ] **5.6** Run all tests → all pass

---

## Phase 6: Manual Agent Execution (TDD)
> Tests for running agents from the API.

- [ ] **6.1** Write tests: `src/__tests__/api/agent-run.test.ts`
  - POST /api/agents/[id]/run — creates ExecutionLog, returns stream
  - Rejects if agent not found or inactive
  - ExecutionLog updated on completion/failure
  - GET /api/agents/[id]/logs — returns logs sorted by date
- [ ] **6.2** Implement `POST /api/agents/[id]/run/route.ts` with SSE streaming
- [ ] **6.3** Implement `GET /api/agents/[id]/logs/route.ts`
- [ ] **6.4** Implement `GET /api/logs/route.ts` (global logs with filters)
- [ ] **6.5** Run tests → all pass

---

## Phase 7: Email Integration (TDD)
> Tests for the email webhook and reply flow.

- [ ] **7.1** Write tests: `src/__tests__/api/webhook-email.test.ts`
  - Valid Inbound.new payload → finds agent by email → triggers run
  - Invalid payload → 400
  - Unknown email → 404
  - Inactive agent → 404
  - ExecutionLog created with email metadata
- [ ] **7.2** Write tests: `src/__tests__/lib/inbound.test.ts`
  - Client sends reply with correct threading headers
  - Creates email address on Inbound.new
  - Deletes email address on Inbound.new
- [ ] **7.3** Implement `src/lib/inbound.ts` — Inbound.new client singleton
- [ ] **7.4** Implement `POST /api/webhook/email/route.ts`
- [ ] **7.5** Wire agent creation to auto-create Inbound.new email address
- [ ] **7.6** Wire agent deletion to auto-delete Inbound.new email address
- [ ] **7.7** Run tests → all pass

---

## Phase 8: UI — Layout & Navigation
> Dark mode shell. Component tests.

- [ ] **8.1** Write tests: `src/__tests__/components/layout.test.tsx`
  - Sidebar renders with all nav links
  - Active page is highlighted
  - Layout renders children
- [ ] **8.2** Root layout (`src/app/layout.tsx`): dark background, sidebar
- [ ] **8.3** Sidebar component: Dashboard, MCP Servers, Skills, Logs
- [ ] **8.4** Dark mode: black/dark-gray backgrounds, white text, blue (#3B82F6) accent
- [ ] **8.5** Add Inter + JetBrains Mono fonts
- [ ] **8.6** Run tests → all pass

---

## Phase 9: UI — Dashboard
> Agent grid with stats.

- [ ] **9.1** Write tests: `src/__tests__/pages/dashboard.test.tsx`
  - Renders agent cards with name, email, status
  - Shows stats bar (total, active, runs today)
  - Empty state when no agents
  - "New Agent" button links correctly
- [ ] **9.2** Dashboard page (`src/app/page.tsx`)
- [ ] **9.3** Agent card component
- [ ] **9.4** Run tests → all pass

---

## Phase 10: UI — Agent Detail & Config
> Main agent configuration page.

- [ ] **10.1** Write tests: `src/__tests__/pages/agent-detail.test.tsx`
  - Renders agent header with name, email, active toggle
  - System prompt textarea shows current value
  - MCP servers listed with toggle switches
  - Skills listed with toggle switches
  - Test section: input + run button
  - Logs section shows recent executions
  - Delete button triggers confirmation
- [ ] **10.2** Agent detail page (`src/app/agents/[id]/page.tsx`)
- [ ] **10.3** Reusable toggle switch component
- [ ] **10.4** Streamed response display for test section
- [ ] **10.5** Run tests → all pass

---

## Phase 11: UI — Agent Create
> Form to create new agents.

- [ ] **11.1** Write tests: `src/__tests__/pages/agent-create.test.tsx`
  - Form renders with all fields
  - Email prefix auto-appends @utxoag.com
  - Validation: name required, email prefix format
  - Submit calls API and redirects
- [ ] **11.2** Create agent page (`src/app/agents/new/page.tsx`)
- [ ] **11.3** Run tests → all pass

---

## Phase 12: UI — MCP Servers & Skills Pages
> Management pages for global configs.

- [ ] **12.1** Write tests: `src/__tests__/pages/mcp-servers.test.tsx`
  - Lists all servers with type badges
  - Add form shows correct fields per type
  - Edit/delete works
  - Shows "Used by X agents" count
- [ ] **12.2** Write tests: `src/__tests__/pages/skills.test.tsx`
  - Lists all skills
  - Add/edit with name, description, content
  - Shows "Used by X agents" count
- [ ] **12.3** MCP Servers page
- [ ] **12.4** Skills page
- [ ] **12.5** Run tests → all pass

---

## Phase 13: UI — Logs Page
> Global execution log viewer.

- [ ] **13.1** Write tests: `src/__tests__/pages/logs.test.tsx`
  - Table renders with correct columns
  - Filters work (agent, status, trigger)
  - Expandable rows show full input/output
  - Empty state when no logs
- [ ] **13.2** Logs page (`src/app/logs/page.tsx`)
- [ ] **13.3** Run tests → all pass

---

## Phase 14: Polish & Deploy
> Final touches, CI, and Railway deployment.

- [ ] **14.1** Loading skeletons and error states for all pages
- [ ] **14.2** Empty states for zero-data scenarios
- [ ] **14.3** Toast notifications (created, updated, deleted, error)
- [ ] **14.4** Create `Dockerfile` (Node.js + Python in same container)
- [ ] **14.5** Create Railway project and link
- [ ] **14.6** Configure Railway: build command runs `vitest run` before deploy
- [ ] **14.7** Set environment variables on Railway
- [ ] **14.8** Setup Inbound.new domain (utxoag.com) with webhook URL → Railway
- [ ] **14.9** Deploy to Railway, verify all tests pass in CI
- [ ] **14.10** End-to-end test: create agent via UI → send email → receive reply
- [ ] **14.11** Seed database with example agents, MCP servers, and skills

---

## Notes
- Focus on TDD: tests before implementation in every phase
- Run `npx vitest run` after each phase to verify
- Update this file after completing each task (mark [x])
- Commit after each completed phase
