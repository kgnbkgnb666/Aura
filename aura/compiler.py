from __future__ import annotations

from .models import CompileRequest
from .providers.llm import LLMProvider, RuleBasedCompiler


class PromptCompiler:
    def __init__(self, llm: LLMProvider | None = None) -> None:
        self.llm = llm or RuleBasedCompiler()

    def compile(self, request: CompileRequest) -> str:
        return self.llm.chat(request.as_messages()).strip()

