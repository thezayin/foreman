import base64
import json
from uuid import uuid4

import httpx
import pytest
from cryptography.exceptions import InvalidTag

from foreman_cp.core.security.impl.aes_gcm_envelope_cipher import ProviderEnvelopeCipher
from foreman_cp.core.security.key_wrapping_provider import (
    AwsKmsEnvelopeProvider,
    HashiCorpVaultTransitProvider,
    LocalMasterKeyProvider,
)


@pytest.mark.anyio
async def test_local_master_key_provider_round_trip_and_aad_isolation() -> None:
    master_b64 = base64.b64encode(b"0123456789abcdef0123456789abcdef").decode("ascii")
    provider = LocalMasterKeyProvider(master_b64)
    cipher = ProviderEnvelopeCipher(provider)

    tenant_a = uuid4()
    tenant_b = uuid4()
    env = await cipher.encrypt(tenant_a, "sk_live_tenant_a_secret")

    decrypted = await cipher.decrypt(
        tenant_a,
        env.encrypted_secret,
        env.wrapped_dek,
        env.iv,
    )
    assert decrypted == "sk_live_tenant_a_secret"

    with pytest.raises(InvalidTag):
        await cipher.decrypt(tenant_b, env.encrypted_secret, env.wrapped_dek, env.iv)


@pytest.mark.anyio
async def test_hashicorp_vault_transit_provider_round_trip() -> None:
    stored_plaintexts: dict[str, str] = {}

    def handler(request: httpx.Request) -> httpx.Response:
        assert request.headers.get("X-Vault-Token") == "hvs.test-token"
        body = json.loads(request.content.decode("utf-8"))
        ctx = body["context"]
        if request.url.path.endswith("/encrypt/foreman-kek"):
            token = f"vault:v1:{base64.b64encode(ctx.encode('utf-8')).decode('ascii')}"
            stored_plaintexts[token] = body["plaintext"]
            return httpx.Response(200, json={"data": {"ciphertext": token}})
        if request.url.path.endswith("/decrypt/foreman-kek"):
            ct = body["ciphertext"]
            return httpx.Response(200, json={"data": {"plaintext": stored_plaintexts[ct]}})
        return httpx.Response(404)

    async with httpx.AsyncClient(transport=httpx.MockTransport(handler)) as client:
        provider = HashiCorpVaultTransitProvider(
            vault_addr="https://vault.internal:8200",
            vault_token="hvs.test-token",
            key_name="foreman-kek",
            http_client=client,
        )
        cipher = ProviderEnvelopeCipher(provider)
        tenant_id = uuid4()
        env = await cipher.encrypt(tenant_id, "ghp_vault_wrapped_secret")
        assert env.wrapped_dek.startswith(b"vault:v1:")
        recovered = await cipher.decrypt(
            tenant_id,
            env.encrypted_secret,
            env.wrapped_dek,
            env.iv,
        )
        assert recovered == "ghp_vault_wrapped_secret"


@pytest.mark.anyio
async def test_aws_kms_envelope_provider_signs_sigv4_and_round_trips() -> None:
    saved_blob = b""

    def handler(request: httpx.Request) -> httpx.Response:
        nonlocal saved_blob
        auth = request.headers.get("Authorization", "")
        assert auth.startswith("AWS4-HMAC-SHA256 Credential=AKIA_TEST/")
        target = request.headers.get("X-Amz-Target", "")
        body = json.loads(request.content.decode("utf-8"))
        assert "tenant_id" in body["EncryptionContext"]

        if target == "TrentService.Encrypt":
            saved_blob = base64.b64decode(body["Plaintext"])
            fake_cipher = base64.b64encode(b"kms-wrapped-" + saved_blob).decode("ascii")
            return httpx.Response(200, json={"CiphertextBlob": fake_cipher})
        if target == "TrentService.Decrypt":
            raw = base64.b64decode(body["CiphertextBlob"])
            assert raw.startswith(b"kms-wrapped-")
            plain_b64 = base64.b64encode(raw[len(b"kms-wrapped-") :]).decode("ascii")
            return httpx.Response(200, json={"Plaintext": plain_b64})
        return httpx.Response(400)

    async with httpx.AsyncClient(transport=httpx.MockTransport(handler)) as client:
        provider = AwsKmsEnvelopeProvider(
            key_id="arn:aws:kms:eu-west-2:123456789012:key/test-key",
            region="eu-west-2",
            access_key_id="AKIA_TEST",
            secret_access_key="SECRET_TEST_KEY",
            endpoint_url="https://kms.eu-west-2.amazonaws.com",
            http_client=client,
        )
        cipher = ProviderEnvelopeCipher(provider)
        tenant_id = uuid4()
        env = await cipher.encrypt(tenant_id, "sk-ant-aws-kms-secret")
        recovered = await cipher.decrypt(
            tenant_id,
            env.encrypted_secret,
            env.wrapped_dek,
            env.iv,
        )
        assert recovered == "sk-ant-aws-kms-secret"
