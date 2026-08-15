# AI Testing Platform

An AI-native software testing platform — built for learning, portfolio, and eventual commercial use.

> **Current phase: Phase 1 — Project Foundation**
> The application is in its foundational stage. No business features are implemented yet.

---

## What Is This?

A platform for building, managing, and executing software tests — with AI assistance throughout the workflow.

The platform is being built deliberately and incrementally, learning advanced software testing architecture along the way.

### Why It Exists

1. **Learning** — Deep exploration of software testing architecture: domain modelling, runner abstractions, evaluation pipelines, traceability
2. **Portfolio** — A technically strong, well-architected project demonstrating engineering judgement
3. **Product direction** — May evolve into a commercial testing platform

---

## Planned Capabilities

`
BRD / Requirements Document
          |
          v
AI Requirement Extraction
          |
          v
AI Test Case Generation
          |
          v
  Human Review + Approval
          |
          v
  Canonical TestCase
  (structured intent)
          |
    ______v______
   |             |             |
   v             v             v
Manual       Playwright    RAG/LLM
Execution    Execution    Evaluation
   |             |             |
   \_____________v_____________/
                 |
           TestResult
                 |
         Evidence + Analysis
                 |
           Traceability
`

The most important architectural principle:

> **A TestCase represents test intent — not a specific execution technology.**
> The same TestCase can be run by a manual tester, Playwright, or an evaluation engine.

---

## Technology Stack

| Layer | Technology |
|---|---|
| Frontend | React 19, TypeScript, Vite, React Router, TanStack Query, Material UI |
| Backend | Node.js, Sails.js, TypeScript, PostgreSQL, Knex (migrations) |
| Automation | Playwright |
| Evaluation | Python, FastAPI, RAGAS (future: DeepEval, custom evaluators) |

---

## Repository Structure

```
playwright-ai/
├── .github/
│   └── copilot-instructions.md   Stable engineering rules for Copilot
│
├── docs/
│   ├── architecture/
│   │   ├── system-architecture.md
│   │   ├── domain-model.md
│   │   ├── execution-architecture.md
│   │   └── evaluation-architecture.md
│   ├── specifications/
│   │   ├── test-definition.md
│   │   ├── api-conventions.md
│   │   └── ai-contracts.md
│   └── roadmap.md
│
├── frontend/                     React + Vite + TypeScript + MUI
│   └── src/
│       ├── main.tsx              Providers: Router, QueryClient, MUI Theme
│       ├── App.tsx               Route definitions
│       └── theme.ts              MUI theme
│
├── backend/                      Sails.js + TypeScript + PostgreSQL
│   ├── app.ts                    Entry point
│   ├── knexfile.ts               DB configuration (dev/test/prod)
│   ├── api/controllers/          Thin controllers
│   ├── config/                   Sails configuration
│   ├── db/
│   │   ├── index.ts              Singleton Knex instance
│   │   └── migrations/           All schema changes go here
│   └── src/types/
│       ├── domain.ts             Canonical domain interfaces
│       └── sails.ts              Sails request/response types
│
└── evaluation/                   Python + FastAPI + RAGAS
    ├── main.py                   FastAPI application
    ├── routers/health.py         Health endpoint
    ├── requirements.txt
    └── tests/
```

---

## Getting Started

### Prerequisites

- Node.js 20+
- PostgreSQL 15+
- Python 3.11+

### 1. Install Node.js dependencies

```bash
npm install
```

### 2. Configure the backend

```bash
cp backend/.env.example backend/.env
# Edit backend/.env — set DATABASE_URL to your PostgreSQL connection string
```

### 3. Run database migrations

```bash
cd backend
npm run migrate:latest
```

### 4. Configure the evaluation service

```bash
cp evaluation/.env.example evaluation/.env
cd evaluation
python -m venv .venv
.venv\Scripts\activate      # Windows
source .venv/bin/activate   # macOS/Linux
pip install -r requirements.txt
```

### 5. Start development servers

```bash
# From the root — starts backend + frontend concurrently
npm run dev

# Or individually:
npm run dev:backend
npm run dev:frontend

# Evaluation service (from evaluation/):
uvicorn main:app --reload
```

### Service Ports

| Service | Port |
|---|---|
| React (Vite) | 5173 |
| Sails.js | 1337 |
| FastAPI | 8000 |
| PostgreSQL | 5432 |

---

## Architecture

Full architectural documentation lives in docs/:

| Document | Purpose |
|---|---|
| [System Architecture](docs/architecture/system-architecture.md) | Service layers, communication, ports |
| [Domain Model](docs/architecture/domain-model.md) | Entity definitions and relationships |
| [Execution Architecture](docs/architecture/execution-architecture.md) | TestRunner abstraction and runner design |
| [Evaluation Architecture](docs/architecture/evaluation-architecture.md) | Python evaluation service design |
| [Test Definition](docs/specifications/test-definition.md) | Canonical TestCase + TestStep format |
| [API Conventions](docs/specifications/api-conventions.md) | REST conventions, status codes, pagination |
| [AI Contracts](docs/specifications/ai-contracts.md) | AIProvider abstraction, generation lifecycle |
| [Roadmap](docs/roadmap.md) | 16-phase development plan |

---

## Development Phases

| Phase | Description | Status |
|---|---|---|
| 1 | Project Foundation | ✅ Complete |
| 2 | Domain Model + Database | Pending |
| 3 | Sails API Foundation | Pending |
| 4 | React Foundation | Pending |
| 5 | Manual Test Execution | Pending |
| 6 | TestRunner Abstraction | Pending |
| 7 | Playwright Runner | Pending |
| 8 | Application Explorer | Pending |
| 9 | AI Test Generation | Pending |
| 10 | AI Navigation | Pending |
| 11 | Python Evaluation Service | Pending |
| 12 | RAGAS Integration | Pending |
| 13 | Evaluation Plugin Architecture | Pending |
| 14 | Async Execution | Pending |
| 15 | Reporting + Traceability | Pending |
| 16 | CI/CD + Production Hardening | Pending |
