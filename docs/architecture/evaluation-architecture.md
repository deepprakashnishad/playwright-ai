# Evaluation Architecture

## Overview

The evaluation system is responsible for assessing the quality of
AI-generated outputs — primarily RAG pipelines and LLM responses.

It lives in a **separate Python service** and communicates with Sails
over HTTP. Sails must not import Python libraries, RAGAS, or DeepEval directly.

---

## System Boundary

```
Sails.js Backend
      │
      │  HTTP POST /api/v1/evaluate
      │  { EvaluationRequest }
      ▼
Python FastAPI Service
      │
      ▼
EvaluationProvider (interface)
      │
      ├── RagasProvider
      ├── DeepEvalProvider
      ├── LlmJudgeProvider
      └── CustomProvider
      │
      ▼
EvaluationResult
      │
      │  HTTP 200 { EvaluationResult }
      ▼
Sails.js Backend
```

---

## Communication Contract

Sails communicates through a **stable HTTP contract**.
The contract must not expose RAGAS or DeepEval implementation details.

### EvaluationRequest (Sails → Python)

```json
{
  "provider": "ragas",
  "type": "rag_evaluation",
  "payload": {
    "question": "What is the refund policy?",
    "answer": "You can return items within 30 days.",
    "contexts": [
      "Our refund policy allows returns within 30 days of purchase."
    ],
    "ground_truth": "Items can be returned within 30 days."
  },
  "options": {}
}
```

### EvaluationResult (Python → Sails)

```json
{
  "provider": "ragas",
  "type": "rag_evaluation",
  "scores": {
    "faithfulness": 0.95,
    "answer_relevancy": 0.88,
    "context_precision": 0.91,
    "context_recall": 0.87
  },
  "metadata": {
    "model": "gpt-4o",
    "evaluated_at": "2026-08-15T12:00:00Z"
  }
}
```

The `scores` object is provider-specific. Sails stores it as JSONB.
Sails does not interpret individual score keys — it stores and surfaces them.

---

## EvaluationProvider Interface (Python)

```python
from abc import ABC, abstractmethod
from dataclasses import dataclass
from typing import Any

@dataclass
class EvaluationInput:
    type: str
    payload: dict[str, Any]
    options: dict[str, Any]

@dataclass
class EvaluationResult:
    provider: str
    type: str
    scores: dict[str, float]
    metadata: dict[str, Any]

class EvaluationProvider(ABC):
    @abstractmethod
    async def evaluate(self, input: EvaluationInput) -> EvaluationResult:
        ...
```

All providers implement this interface.
The FastAPI router selects the correct provider based on `request.provider`.

---

## Planned Providers

| Provider | Status | Description |
|---|---|---|
| `RagasProvider` | Phase 12 | RAGAS metrics: faithfulness, relevancy, precision, recall |
| `DeepEvalProvider` | Future | DeepEval metrics and test cases |
| `LlmJudgeProvider` | Future | Custom LLM-as-judge evaluation |
| `CustomProvider` | Future | User-defined evaluation logic |

Do not implement providers before their phase.

---

## Why a Separate Service?

1. **Dependency isolation** — RAGAS, DeepEval, and LLM libraries are Python-only.
   They cannot run in Node.js.
2. **Independent scaling** — Evaluation jobs may be CPU/memory intensive.
   Decoupling allows the evaluation service to scale independently.
3. **Technology flexibility** — The Python ML ecosystem evolves rapidly.
   A separate service allows upgrading evaluation libraries without touching the Sails application.
4. **Clean contract** — The HTTP boundary forces an explicit, stable interface
   that prevents evaluation internals from leaking into the Sails domain model.

---

## Implementation Order

1. Python service stub + health endpoint — ✅ Phase 1
2. RAGAS integration + `RagasProvider` — Phase 12
3. `EvaluationProvider` plugin architecture — Phase 13
4. DeepEval support — Future
5. LLM-as-judge support — Future

---

## Security

- The evaluation service accepts requests only from the Sails backend (CORS + network policy)
- AI provider API keys are held in the evaluation service's `.env`, not in Sails
- Evaluation payloads must not contain raw SQL, file paths, or executable content
- All provider names in requests must be validated against a known allowlist
