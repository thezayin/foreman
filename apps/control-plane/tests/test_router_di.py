from datetime import UTC, datetime
from uuid import uuid4

from fastapi import FastAPI
from fastapi.testclient import TestClient

from foreman_cp.core.result.result import Result, Success
from foreman_cp.features.policies.delivery.http.policy_router import router as policy_router
from foreman_cp.features.policies.domain.entities.policy_entities import (
    PolicyEntity,
    PolicyVersionEntity,
)
from foreman_cp.features.policies.domain.usecases.publish_policy_version_usecase import (
    PublishPolicyVersionInput,
    PublishPolicyVersionUseCase,
)


class StubPublishPolicyVersionUseCase(PublishPolicyVersionUseCase):
    async def execute(self, command: PublishPolicyVersionInput) -> Result[PolicyEntity]:
        now = datetime.now(UTC)
        version = PolicyVersionEntity(
            id=command.version_id,
            policy_id=command.policy_id,
            tenant_id=command.tenant_id,
            version_num=1,
            english_prompt="Hold stripe payouts over 5000",
            compiled_rego="package foreman.policy\nimport rego.v1\ndefault decision := \"ALLOW\"\n",
            test_cases=[],
            status="active",
            created_at=now,
        )
        return Success(
            PolicyEntity(
                id=command.policy_id,
                tenant_id=command.tenant_id,
                name="Treasury Guardrail",
                description=None,
                active_version_id=command.version_id,
                enforcement_mode="enforce",
                latest_version=version,
                created_at=now,
                updated_at=now,
            )
        )


def test_publish_policy_endpoint_resolves_app_state_dependency() -> None:
    app = FastAPI()
    app.state.publish_policy_version_use_case = StubPublishPolicyVersionUseCase()
    app.include_router(policy_router)

    tenant_id = str(uuid4())
    policy_id = str(uuid4())
    version_id = str(uuid4())

    client = TestClient(app)
    response = client.post(
        f"/v1/policies/{policy_id}/versions/{version_id}/publish",
        headers={"X-Tenant-ID": tenant_id},
    )

    assert response.status_code == 200
    payload = response.json()
    assert payload["active_version_id"] == version_id
    assert payload["latest_version"]["status"] == "active"
