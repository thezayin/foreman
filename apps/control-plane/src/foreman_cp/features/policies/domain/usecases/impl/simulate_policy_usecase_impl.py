from foreman_cp.core.policy.policy_compiler import PolicyCompiler
from foreman_cp.core.result.result import Failure, Result
from foreman_cp.features.policies.domain.entities.policy_entities import PolicySimulationResult
from foreman_cp.features.policies.domain.errors.policy_errors import PolicyValidationError
from foreman_cp.features.policies.domain.repositories.rego_verifier_repository import (
    RegoVerifierRepository,
)
from foreman_cp.features.policies.domain.usecases.simulate_policy_usecase import (
    SimulatePolicyInput,
    SimulatePolicyUseCase,
)


class SimulatePolicyUseCaseImpl(SimulatePolicyUseCase):
    def __init__(
        self,
        compiler: PolicyCompiler,
        verifier: RegoVerifierRepository,
    ) -> None:
        self._compiler = compiler
        self._verifier = verifier

    async def execute(self, command: SimulatePolicyInput) -> Result[PolicySimulationResult]:
        rego_source = (command.compiled_rego or "").strip()
        if not rego_source:
            prompt = (command.english_prompt or "").strip()
            if not prompt and not command.clauses:
                return Failure(
                    PolicyValidationError(
                        "Provide either compiled_rego, english_prompt, or rule clauses to simulate"
                    )
                )
            compile_res = self._compiler.compile_to_rego(prompt, command.clauses)
            if isinstance(compile_res, Failure):
                return compile_res
            rego_source = compile_res.value

        return await self._verifier.simulate_rego(rego_source, command.sample_input)
