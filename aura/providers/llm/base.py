from __future__ import annotations

from typing import Protocol


class LLMProvider(Protocol):
    name: str
    is_configured: bool
    supports_structured_output: bool

    def chat(self, messages: list[dict[str, str]]) -> str:
        raise NotImplementedError


class UnsupportedLLMCapabilityError(RuntimeError):
    pass
