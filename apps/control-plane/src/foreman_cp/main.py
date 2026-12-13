from collections.abc import AsyncIterator
from contextlib import asynccontextmanager
from uuid import UUID

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from foreman_cp.core.auth.jwt_verifier import JwtTokenVerifier, JwtVerifierConfig
from foreman_cp.core.config.settings import get_settings
from foreman_cp.core.database.postgres import create_postgres_pool
from foreman_cp.core.database.redis import create_redis_client
from foreman_cp.core.policy.impl.deterministic_rego_compiler import DeterministicRegoCompiler
from foreman_cp.core.security.impl.aes_gcm_envelope_cipher import AesGcmEnvelopeCipher
from foreman_cp.core.security.impl.sha256_token_generator import Sha256AgentTokenGenerator
from foreman_cp.core.security.key_wrapping_provider import (
    AwsKmsEnvelopeProvider,
    HashiCorpVaultTransitProvider,
    KeyWrappingProvider,
    LocalMasterKeyProvider,
)
from foreman_cp.core.security.password_hasher import hash_password
from foreman_cp.features.agents.data.repositories.agent_repository_impl import (
    AgentRepositoryImpl,
)
from foreman_cp.features.agents.data.repositories.redis_agent_cache_repository_impl import (
    RedisAgentCacheRepositoryImpl,
)
from foreman_cp.features.agents.delivery.http.agent_router import router as agent_router
from foreman_cp.features.agents.domain.usecases.impl.list_agents_usecase_impl import (
    ListAgentsUseCaseImpl,
)
from foreman_cp.features.agents.domain.usecases.impl.register_agent_usecase_impl import (
    RegisterAgentUseCaseImpl,
)
from foreman_cp.features.agents.domain.usecases.impl.update_agent_status_usecase_impl import (
    UpdateAgentStatusUseCaseImpl,
)
from foreman_cp.features.approvals.data.repositories.approval_repository_impl import (
    ApprovalRepositoryImpl,
)
from foreman_cp.features.approvals.data.repositories.httpx_replay_forwarder_repository_impl import (
    HttpxReplayForwarderRepositoryImpl,
)
from foreman_cp.features.approvals.delivery.http.approval_router import router as approval_router
from foreman_cp.features.approvals.domain.usecases.impl.approve_approval_ticket_usecase_impl import (
    ApproveApprovalTicketUseCaseImpl,
)
from foreman_cp.features.approvals.domain.usecases.impl.list_approval_tickets_usecase_impl import (
    ListApprovalTicketsUseCaseImpl,
)
from foreman_cp.features.approvals.domain.usecases.impl.reject_approval_ticket_usecase_impl import (
    RejectApprovalTicketUseCaseImpl,
)
from foreman_cp.features.audit.data.repositories.audit_repository_impl import (
    AuditRepositoryImpl,
)
from foreman_cp.features.audit.delivery.http.audit_router import router as audit_router
from foreman_cp.features.audit.domain.services.impl.sha256_audit_chain_verifier_impl import (
    Sha256AuditChainVerifierImpl,
)
from foreman_cp.features.audit.domain.usecases.impl.build_audit_report_usecase_impl import (
    BuildAuditReportUseCaseImpl,
)
from foreman_cp.features.audit.domain.usecases.impl.list_audit_events_usecase_impl import (
    ListAuditEventsUseCaseImpl,
)
from foreman_cp.features.audit.domain.usecases.impl.verify_audit_chain_usecase_impl import (
    VerifyAuditChainUseCaseImpl,
)
from foreman_cp.features.budgets.data.repositories.budget_repository_impl import (
    BudgetRepositoryImpl,
)
from foreman_cp.features.budgets.delivery.http.budget_router import router as budget_router
from foreman_cp.features.budgets.domain.usecases.impl.get_spend_overview_usecase_impl import (
    GetSpendOverviewUseCaseImpl,
)
from foreman_cp.features.budgets.domain.usecases.impl.update_agent_budget_usecase_impl import (
    UpdateAgentBudgetUseCaseImpl,
)
from foreman_cp.features.health.data.repositories.health_repository_impl import (
    HealthRepositoryImpl,
)
from foreman_cp.features.health.delivery.http.health_router import router as health_router
from foreman_cp.features.health.domain.usecases.impl.check_system_health_usecase_impl import (
    CheckSystemHealthUseCaseImpl,
)
from foreman_cp.features.notifications.data.repositories.httpx_notification_probe_impl import (
    HttpxNotificationProbeRepositoryImpl,
)
from foreman_cp.features.notifications.data.repositories.notification_repository_impl import (
    NotificationRepositoryImpl,
)
from foreman_cp.features.notifications.data.repositories.redis_notification_cache_impl import (
    RedisNotificationCacheRepositoryImpl,
)
from foreman_cp.features.notifications.delivery.http.notification_router import (
    router as notification_router,
)
from foreman_cp.features.notifications.domain.usecases.impl.notification_usecases_impl import (
    CreateNotificationChannelUseCaseImpl,
    DeleteNotificationChannelUseCaseImpl,
    ListNotificationChannelsUseCaseImpl,
    TestNotificationChannelUseCaseImpl,
    UpdateNotificationChannelUseCaseImpl,
)
from foreman_cp.features.policies.data.repositories.opa_cli_rego_verifier_repository_impl import (
    OpaCliRegoVerifierRepositoryImpl,
)
from foreman_cp.features.policies.data.repositories.policy_repository_impl import (
    PolicyRepositoryImpl,
)
from foreman_cp.features.policies.data.repositories.redis_policy_cache_repository_impl import (
    RedisPolicyCacheRepositoryImpl,
)
from foreman_cp.features.policies.delivery.http.policy_router import router as policy_router
from foreman_cp.features.policies.domain.usecases.impl.create_and_compile_policy_usecase_impl import (
    CreateAndCompilePolicyUseCaseImpl,
)
from foreman_cp.features.policies.domain.usecases.impl.list_policies_usecase_impl import (
    ListPoliciesUseCaseImpl,
)
from foreman_cp.features.policies.domain.usecases.impl.publish_policy_version_usecase_impl import (
    PublishPolicyVersionUseCaseImpl,
)
from foreman_cp.features.policies.domain.usecases.impl.simulate_policy_usecase_impl import (
    SimulatePolicyUseCaseImpl,
)
from foreman_cp.features.users.data.repositories.user_repository_impl import (
    UserRepositoryImpl,
)
from foreman_cp.features.users.delivery.http.user_router import auth_router, users_router
from foreman_cp.features.users.domain.usecases.impl.user_usecases_impl import (
    AuthenticateUserUseCaseImpl,
    CreateTenantUserUseCaseImpl,
    DeleteTenantUserUseCaseImpl,
    ListTenantUsersUseCaseImpl,
    UpdateTenantUserRoleUseCaseImpl,
)
from foreman_cp.features.vault.data.repositories.vault_repository_impl import (
    VaultRepositoryImpl,
)
from foreman_cp.features.vault.delivery.http.vault_router import router as vault_router
from foreman_cp.features.vault.domain.usecases.impl.list_credentials_usecase_impl import (
    ListCredentialsUseCaseImpl,
)
from foreman_cp.features.vault.domain.usecases.impl.store_credential_usecase_impl import (
    StoreCredentialUseCaseImpl,
)


def _build_key_wrapping_provider() -> KeyWrappingProvider:
    settings = get_settings()
    if settings.kms_provider == "aws_kms":
        return AwsKmsEnvelopeProvider(
            key_id=settings.aws_kms_key_id or "",
            region=settings.aws_region,
            endpoint_url=settings.aws_kms_endpoint_url,
        )
    if settings.kms_provider == "vault_transit":
        return HashiCorpVaultTransitProvider(
            vault_addr=settings.vault_addr or "",
            vault_token=settings.vault_token or "",
            key_name=settings.vault_transit_key,
            mount_path=settings.vault_transit_mount,
        )
    return LocalMasterKeyProvider(settings.local_vault_master_key)


def create_app() -> FastAPI:
    settings = get_settings()
    jwt_verifier = JwtTokenVerifier(
        JwtVerifierConfig(
            hs256_secret=settings.jwt_hs256_secret,
            rsa_public_key_pem=settings.jwt_rsa_public_key_pem,
            expected_issuer=settings.jwt_expected_issuer,
            expected_audience=settings.jwt_expected_audience,
        )
    )

    @asynccontextmanager
    async def lifespan(app: FastAPI) -> AsyncIterator[None]:
        pg_pool = await create_postgres_pool(settings.database_url)
        redis_client = create_redis_client(settings.redis_url)
        cipher = AesGcmEnvelopeCipher(settings.local_vault_master_key)
        app.state.key_wrapping_provider = _build_key_wrapping_provider()
        token_gen = Sha256AgentTokenGenerator()
        policy_compiler = DeterministicRegoCompiler()

        health_repo = HealthRepositoryImpl(pg_pool=pg_pool, redis_client=redis_client)
        app.state.check_health_use_case = CheckSystemHealthUseCaseImpl(
            repository=health_repo,
            region=settings.data_residency_region,
        )

        vault_repo = VaultRepositoryImpl(pg_pool=pg_pool)
        app.state.store_credential_use_case = StoreCredentialUseCaseImpl(
            repository=vault_repo,
            cipher=cipher,
        )
        app.state.list_credentials_use_case = ListCredentialsUseCaseImpl(
            repository=vault_repo,
        )

        agent_repo = AgentRepositoryImpl(pg_pool=pg_pool)
        agent_cache_repo = RedisAgentCacheRepositoryImpl(redis_client=redis_client)
        app.state.register_agent_use_case = RegisterAgentUseCaseImpl(
            repository=agent_repo,
            token_generator=token_gen,
        )
        app.state.list_agents_use_case = ListAgentsUseCaseImpl(repository=agent_repo)
        app.state.update_agent_status_use_case = UpdateAgentStatusUseCaseImpl(
            repository=agent_repo,
            cache_repository=agent_cache_repo,
        )

        policy_repo = PolicyRepositoryImpl(pg_pool=pg_pool)
        policy_cache_repo = RedisPolicyCacheRepositoryImpl(redis_client=redis_client)
        rego_verifier = OpaCliRegoVerifierRepositoryImpl()
        app.state.create_policy_use_case = CreateAndCompilePolicyUseCaseImpl(
            compiler=policy_compiler,
            verifier=rego_verifier,
            repository=policy_repo,
        )
        app.state.list_policies_use_case = ListPoliciesUseCaseImpl(repository=policy_repo)
        app.state.publish_policy_version_use_case = PublishPolicyVersionUseCaseImpl(
            repository=policy_repo,
            cache_repository=policy_cache_repo,
        )
        app.state.simulate_policy_use_case = SimulatePolicyUseCaseImpl(
            compiler=policy_compiler,
            verifier=rego_verifier,
        )

        replay_forwarder = HttpxReplayForwarderRepositoryImpl()
        approval_repo = ApprovalRepositoryImpl(
            pg_pool=pg_pool,
            cipher=cipher,
            forwarder=replay_forwarder,
        )
        app.state.list_approvals_use_case = ListApprovalTicketsUseCaseImpl(
            repository=approval_repo,
        )
        app.state.approve_ticket_use_case = ApproveApprovalTicketUseCaseImpl(
            repository=approval_repo,
        )
        app.state.reject_ticket_use_case = RejectApprovalTicketUseCaseImpl(
            repository=approval_repo,
        )

        budget_repo = BudgetRepositoryImpl(pg_pool=pg_pool, redis_client=redis_client)
        app.state.get_spend_overview_use_case = GetSpendOverviewUseCaseImpl(
            repository=budget_repo,
        )
        app.state.update_agent_budget_use_case = UpdateAgentBudgetUseCaseImpl(
            repository=budget_repo,
        )

        audit_repo = AuditRepositoryImpl(pg_pool=pg_pool)
        audit_verifier = Sha256AuditChainVerifierImpl()
        app.state.list_audit_events_use_case = ListAuditEventsUseCaseImpl(
            repository=audit_repo,
        )
        app.state.verify_audit_chain_use_case = VerifyAuditChainUseCaseImpl(
            repository=audit_repo,
            verifier=audit_verifier,
        )
        app.state.build_audit_report_use_case = BuildAuditReportUseCaseImpl(
            repository=audit_repo,
            verifier=audit_verifier,
        )

        notif_repo = NotificationRepositoryImpl(pg_pool=pg_pool)
        notif_cache_repo = RedisNotificationCacheRepositoryImpl(redis_client=redis_client)
        notif_probe_repo = HttpxNotificationProbeRepositoryImpl()
        dashboard_url = f"http://localhost:{settings.dashboard_port}"
        app.state.create_notification_channel_use_case = CreateNotificationChannelUseCaseImpl(
            repository=notif_repo,
            cache_repository=notif_cache_repo,
        )
        app.state.list_notification_channels_use_case = ListNotificationChannelsUseCaseImpl(
            repository=notif_repo,
        )
        app.state.update_notification_channel_use_case = UpdateNotificationChannelUseCaseImpl(
            repository=notif_repo,
            cache_repository=notif_cache_repo,
        )
        app.state.delete_notification_channel_use_case = DeleteNotificationChannelUseCaseImpl(
            repository=notif_repo,
            cache_repository=notif_cache_repo,
        )
        app.state.test_notification_channel_use_case = TestNotificationChannelUseCaseImpl(
            repository=notif_repo,
            probe_repository=notif_probe_repo,
            dashboard_url=dashboard_url,
        )

        user_repo = UserRepositoryImpl(pg_pool=pg_pool)
        if settings.bootstrap_admin_email and settings.bootstrap_admin_password:
            await user_repo.ensure_bootstrap_admin(
                tenant_id=UUID(settings.default_tenant_id),
                email=settings.bootstrap_admin_email,
                full_name="Foreman Workspace Admin",
                password_hash=hash_password(settings.bootstrap_admin_password),
            )
        app.state.authenticate_user_use_case = AuthenticateUserUseCaseImpl(repository=user_repo)
        app.state.create_user_use_case = CreateTenantUserUseCaseImpl(repository=user_repo)
        app.state.list_users_use_case = ListTenantUsersUseCaseImpl(repository=user_repo)
        app.state.update_user_role_use_case = UpdateTenantUserRoleUseCaseImpl(repository=user_repo)
        app.state.delete_user_use_case = DeleteTenantUserUseCaseImpl(repository=user_repo)

        yield

        await redis_client.aclose()
        await pg_pool.close()

    app = FastAPI(
        title="Foreman Control Plane API",
        version="0.1.0",
        lifespan=lifespan,
    )
    app.state.app_env = settings.app_env
    app.state.default_tenant_id = settings.default_tenant_id
    app.state.jwt_verifier = jwt_verifier
    app.state.jwt_hs256_secret = settings.jwt_hs256_secret
    app.state.allow_dev_header_auth = settings.effective_allow_dev_header_auth

    app.add_middleware(
        CORSMiddleware,
        allow_origins=[f"http://localhost:{settings.dashboard_port}"],
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    app.include_router(health_router)
    app.include_router(auth_router)
    app.include_router(users_router)
    app.include_router(vault_router)
    app.include_router(agent_router)
    app.include_router(policy_router)
    app.include_router(approval_router)
    app.include_router(budget_router)
    app.include_router(audit_router)
    app.include_router(notification_router)
    return app


app = create_app()
