import base64
import json
import time
from uuid import UUID, uuid4

from cryptography.hazmat.primitives import hashes, serialization
from cryptography.hazmat.primitives.asymmetric import padding, rsa
from fastapi import Depends, FastAPI
from fastapi.testclient import TestClient

from foreman_cp.core.auth.jwt_verifier import (
    JwtTokenVerifier,
    JwtVerifierConfig,
    mint_hs256_jwt,
)
from foreman_cp.core.auth.principal import AuthenticatedPrincipal
from foreman_cp.core.auth.rbac import CurrentPrincipalDep, require_roles


def _build_test_app(*, allow_dev_header_auth: bool, verifier: JwtTokenVerifier) -> FastAPI:
    app = FastAPI()
    app.state.allow_dev_header_auth = allow_dev_header_auth
    app.state.jwt_verifier = verifier

    @app.get("/me")
    async def me(principal: CurrentPrincipalDep) -> dict[str, str]:
        return {
            "tenant_id": str(principal.tenant_id),
            "role": principal.role,
            "email": principal.email,
            "auth_method": principal.auth_method,
        }

    @app.post("/admin-only")
    async def admin_only(
        principal: AuthenticatedPrincipal = Depends(require_roles("admin")),  # noqa: B008
    ) -> dict[str, str]:
        return {"ok": principal.role}

    @app.post("/approve")
    async def approve(
        principal: AuthenticatedPrincipal = Depends(require_roles("admin", "approver")),  # noqa: B008
    ) -> dict[str, str]:
        return {"approved_by": principal.email}

    return app


def test_hs256_jwt_verification_and_rbac_guards() -> None:
    secret = "test_jwt_hmac_secret_key_for_foreman_phase3"
    verifier = JwtTokenVerifier(
        JwtVerifierConfig(
            hs256_secret=secret,
            expected_issuer="https://auth.foreman.dev",
            expected_audience="foreman-cp",
        )
    )
    app = _build_test_app(allow_dev_header_auth=False, verifier=verifier)
    client = TestClient(app)

    tenant_id = uuid4()
    approver_token = mint_hs256_jwt(
        {
            "sub": "usr_approver_1",
            "tenant_id": str(tenant_id),
            "email": "alice@acme.co.uk",
            "role": "approver",
            "iss": "https://auth.foreman.dev",
            "aud": "foreman-cp",
            "exp": int(time.time()) + 300,
        },
        secret,
    )

    unauth = client.get("/me", headers={"X-Tenant-ID": str(tenant_id)})
    assert unauth.status_code == 401

    me_res = client.get("/me", headers={"Authorization": f"Bearer {approver_token}"})
    assert me_res.status_code == 200
    assert me_res.json() == {
        "tenant_id": str(tenant_id),
        "role": "approver",
        "email": "alice@acme.co.uk",
        "auth_method": "jwt",
    }

    spoof_res = client.get(
        "/me",
        headers={
            "Authorization": f"Bearer {approver_token}",
            "X-Tenant-ID": str(uuid4()),
        },
    )
    assert spoof_res.status_code == 403

    approve_res = client.post(
        "/approve",
        headers={"Authorization": f"Bearer {approver_token}"},
    )
    assert approve_res.status_code == 200

    forbidden_res = client.post(
        "/admin-only",
        headers={"Authorization": f"Bearer {approver_token}"},
    )
    assert forbidden_res.status_code == 403


def test_rs256_oidc_public_key_verification() -> None:
    private_key = rsa.generate_private_key(public_exponent=65537, key_size=2048)
    public_pem = private_key.public_key().public_bytes(
        encoding=serialization.Encoding.PEM,
        format=serialization.PublicFormat.SubjectPublicKeyInfo,
    ).decode("utf-8")

    tenant_id = UUID("00000000-0000-0000-0000-000000000001")
    header_b64 = base64.urlsafe_b64encode(
        json.dumps({"alg": "RS256", "typ": "JWT"}).encode("utf-8")
    ).rstrip(b"=").decode("ascii")
    payload_b64 = base64.urlsafe_b64encode(
        json.dumps(
            {
                "sub": "oidc|999",
                "https://foreman.dev/tenant_id": str(tenant_id),
                "https://foreman.dev/role": "auditor",
                "email": "auditor@acme.co.uk",
                "exp": int(time.time()) + 300,
            }
        ).encode("utf-8")
    ).rstrip(b"=").decode("ascii")
    signing_input = f"{header_b64}.{payload_b64}".encode("ascii")
    sig = private_key.sign(signing_input, padding.PKCS1v15(), hashes.SHA256())
    sig_b64 = base64.urlsafe_b64encode(sig).rstrip(b"=").decode("ascii")

    verifier = JwtTokenVerifier(JwtVerifierConfig(rsa_public_key_pem=public_pem))
    principal = verifier.verify(f"{header_b64}.{payload_b64}.{sig_b64}")
    assert principal.tenant_id == tenant_id
    assert principal.role == "auditor"
    assert principal.email == "auditor@acme.co.uk"


def test_dev_header_fallback_enforces_x_user_role() -> None:
    verifier = JwtTokenVerifier(JwtVerifierConfig())
    app = _build_test_app(allow_dev_header_auth=True, verifier=verifier)
    client = TestClient(app)
    tenant_id = "00000000-0000-0000-0000-000000000001"

    viewer_res = client.post(
        "/approve",
        headers={"X-Tenant-ID": tenant_id, "X-User-Role": "viewer"},
    )
    assert viewer_res.status_code == 403

    admin_res = client.post(
        "/admin-only",
        headers={"X-Tenant-ID": tenant_id},
    )
    assert admin_res.status_code == 200
