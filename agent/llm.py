"""OpenAI SDK wrapper. Two call helpers: structured-extract (Pydantic
`response_format`) and free-form text.

Why `chat.completions.parse(response_format=PydanticModel)`: it returns a
strictly-validated Pydantic instance and rejects responses that don't match
the schema server-side. Fewer manual JSON.loads + retries than tool-calling.
"""
from __future__ import annotations

import os
from typing import Type, TypeVar

from openai import OpenAI
from pydantic import BaseModel

DEFAULT_MODEL = os.getenv("INTAKE_MODEL", "gpt-4o-2024-08-06")
MAX_TOKENS_EXTRACT = 1024
MAX_TOKENS_RATIONALE = 800

T = TypeVar("T", bound=BaseModel)

_client_singleton: OpenAI | None = None


def client() -> OpenAI:
    global _client_singleton
    if _client_singleton is None:
        if not os.getenv("OPENAI_API_KEY"):
            raise RuntimeError(
                "OPENAI_API_KEY is not set. Copy .env.example to .env and fill it in."
            )
        _client_singleton = OpenAI()
    return _client_singleton


def structured_call(system: str, user: str, schema_cls: Type[T],
                    model: str = DEFAULT_MODEL,
                    max_tokens: int = MAX_TOKENS_EXTRACT) -> T:
    """Server-side strict-schema parse. Returns a validated instance of
    `schema_cls` or raises if the model failed to comply."""
    completion = client().chat.completions.parse(
        model=model,
        messages=[
            {"role": "system", "content": system},
            {"role": "user", "content": user},
        ],
        response_format=schema_cls,
        max_completion_tokens=max_tokens,
    )
    msg = completion.choices[0].message
    if msg.refusal:
        raise RuntimeError(
            f"Model refused to emit {schema_cls.__name__}: {msg.refusal}"
        )
    if msg.parsed is None:
        raise RuntimeError(
            f"Model did not return a parsed {schema_cls.__name__}. "
            f"finish_reason={completion.choices[0].finish_reason!r}"
        )
    return msg.parsed


def text_call(system: str, user: str,
              model: str = DEFAULT_MODEL,
              max_tokens: int = MAX_TOKENS_RATIONALE) -> str:
    completion = client().chat.completions.create(
        model=model,
        messages=[
            {"role": "system", "content": system},
            {"role": "user", "content": user},
        ],
        max_completion_tokens=max_tokens,
    )
    return (completion.choices[0].message.content or "").strip()
