# Agent Builder

## What is this?
Next.js 16 app for creating and managing AI agents that respond to emails. Each agent has a system prompt, MCP servers, and skills. Agents receive emails via Inbound.new webhooks, process them with a Python runner, and reply.

## Stack
- **Framework**: Next.js 16 (App Router), React 19, TypeScript
- **Database**: SQLite via Prisma ORM
- **Styling**: Tailwind CSS v4
- **Testing**: Vitest + Testing Library + MSW
- **Email**: inboundemail package
- **Agent Runner**: Python subprocess (agent-runner/)

## Commands
```bash
npm run dev          # Start dev server
npm run build        # Production build
npx vitest run       # Run all tests
npx prisma studio    # Browse database
npx prisma db push   # Apply schema changes
npx prisma generate  # Regenerate client after schema changes
```

## Project Structure
```
src/
  app/api/           # REST API routes
    agents/          # Agent CRUD + config toggles
    mcp-servers/     # MCP Server CRUD
    skills/          # Skill CRUD
  lib/
    prisma.ts        # Prisma client singleton
  __tests__/         # All test files
prisma/
  schema.prisma      # Database schema
  dev.db             # SQLite database
agent-runner/        # Python agent execution
```

## Database Models
- **Agent** — name, email (unique), systemPrompt, isActive
- **McpServer** — name (unique), type (stdio/http), command/url config
- **Skill** — name (unique), content (prompt text)
- **AgentMcpServer** / **AgentSkill** — M2M join tables with isEnabled toggle
- **ExecutionLog** — audit trail for agent runs

## Testing
- Tests live in `src/__tests__/api/`
- Vitest with jsdom environment, globals enabled
- Tests run sequentially (no parallelism) to avoid DB conflicts
- Each test suite seeds/cleans its own data
- Path alias: `@/` maps to `src/`

## Environment
- `.env` — DATABASE_URL for dev
- `.env.test` — DATABASE_URL for test DB
