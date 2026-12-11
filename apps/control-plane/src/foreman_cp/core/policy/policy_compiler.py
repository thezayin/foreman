from abc import ABC, abstractmethod

from foreman_cp.core.result.result import Result
from foreman_cp.features.policies.domain.entities.policy_entities import PolicyRuleClause


class PolicyCompiler(ABC):
    @abstractmethod
    def compile_to_rego(
        self,
        english_prompt: str,
        explicit_clauses: list[PolicyRuleClause],
    ) -> Result[str]:
        raise NotImplementedError
