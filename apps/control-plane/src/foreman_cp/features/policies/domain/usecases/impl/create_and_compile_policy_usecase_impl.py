from foreman_cp.core.policy.policy_compiler import PolicyCompiler
from foreman_cp.core.result.result import Failure, Result
from foreman_cp.features.policies.domain.entities.policy_entities import PolicyEntity
from foreman_cp.features.policies.domain.errors.policy_errors import PolicyValidationError
from foreman_cp.features.policies.domain.repositories.policy_repository import PolicyRepository
from foreman_cp.features.policies.domain.repositories.rego_verifier_repository import (
    RegoVerifierRepository,
)
from foreman_cp.features.policies.domain.usecases.create_and_compile_policy_usecase import (
    CreateAndCompilePolicyUseCase,
    CreatePolicyInput,
)


class CreateAndCompilePolicyUseCaseImpl(CreateAndCompilePolicyUseCase):
    def __init__(
        self,
        compiler: PolicyCompiler,
        verifier: RegoVerifierRepository,
        repository: PolicyRepository,
    ) -> None:
        self._compiler = compiler
        self._verifier = verifier
        self._repository = repository

    async def execute(self, command: CreatePolicyInput) -> Result[PolicyEntity]:
        clean_name = command.name.strip()
        clean_prompt = command.english_prompt.strip()

        if not clean_name:
            return Failure(PolicyValidationError("Policy name must not be empty"))
        if not clean_prompt:
            return Failure(PolicyValidationError("Policy prompt must not be empty"))

        compile_res = self._compiler.compile_to_rego(clean_prompt, command.clauses)
        if isinstance(compile_res, Failure):
            return compile_res

        verify_res = await self._verifier.verify_rego_syntax(compile_res.value)
        if isinstance(verify_res, Failure):
            return verify_res

        return await self._repository.create_policy_with_initial_version(
            tenant_id=command.tenant_id,
            name=clean_name,
            description=command.description.strip() if command.description else None,
            enforcement_mode=command.enforcement_mode,
            english_prompt=clean_prompt,
            compiled_rego=compile_res.value,
            test_cases=command.test_cases,
        )
