import base64
import hashlib
import hmac
import json
import os
from abc import ABC, abstractmethod
from collections.abc import Mapping
from datetime import UTC, datetime
from urllib.parse import urlparse
from uuid import UUID

import httpx
from cryptography.exceptions import InvalidTag
from cryptography.hazmat.primitives.ciphers.aead import AESGCM


class KeyWrappingError(Exception):
    def __init__(self, message: str) -> None:
        super().__init__(message)
        self.message = message


class KeyWrappingProvider(ABC):
    @property
    @abstractmethod
    def provider_name(self) -> str:
        raise NotImplementedError

    @abstractmethod
    async def wrap_dek(self, tenant_id: UUID, plaintext_dek: bytes) -> bytes:
        raise NotImplementedError

    @abstractmethod
    async def unwrap_dek(self, tenant_id: UUID, wrapped_dek: bytes) -> bytes:
        raise NotImplementedError


class LocalMasterKeyProvider(KeyWrappingProvider):
    def __init__(self, master_key_b64: str) -> None:
        raw_key = base64.b64decode(master_key_b64)
        if len(raw_key) != 32:
            raise ValueError("Master key must decode to exactly 32 bytes for AES-256-GCM")
        self._master_aes = AESGCM(raw_key)

    @property
    def provider_name(self) -> str:
        return "local"

    def wrap_dek_sync(self, tenant_id: UUID, plaintext_dek: bytes) -> bytes:
        aad = str(tenant_id).encode("utf-8")
        dek_iv = os.urandom(12)
        ciphertext = self._master_aes.encrypt(dek_iv, plaintext_dek, aad)
        return dek_iv + ciphertext

    def unwrap_dek_sync(self, tenant_id: UUID, wrapped_dek: bytes) -> bytes:
        if len(wrapped_dek) < 28:
            raise KeyWrappingError("Wrapped DEK payload is too short")
        aad = str(tenant_id).encode("utf-8")
        dek_nonce = wrapped_dek[:12]
        dek_ciphertext = wrapped_dek[12:]
        try:
            return self._master_aes.decrypt(dek_nonce, dek_ciphertext, aad)
        except InvalidTag:
            raise
        except Exception as exc:
            raise KeyWrappingError("Failed to unwrap DEK with local master key") from exc

    async def wrap_dek(self, tenant_id: UUID, plaintext_dek: bytes) -> bytes:
        return self.wrap_dek_sync(tenant_id, plaintext_dek)

    async def unwrap_dek(self, tenant_id: UUID, wrapped_dek: bytes) -> bytes:
        return self.unwrap_dek_sync(tenant_id, wrapped_dek)


class HashiCorpVaultTransitProvider(KeyWrappingProvider):
    def __init__(
        self,
        *,
        vault_addr: str,
        vault_token: str,
        key_name: str = "foreman-tenant-kek",
        mount_path: str = "transit",
        http_client: httpx.AsyncClient | None = None,
    ) -> None:
        clean_addr = vault_addr.strip().rstrip("/")
        if not clean_addr:
            raise ValueError("vault_addr is required for HashiCorp Vault Transit provider")
        if not vault_token.strip():
            raise ValueError("vault_token is required for HashiCorp Vault Transit provider")
        self._vault_addr = clean_addr
        self._vault_token = vault_token.strip()
        self._key_name = key_name.strip()
        self._mount_path = mount_path.strip().strip("/")
        self._client = http_client

    @property
    def provider_name(self) -> str:
        return "vault_transit"

    async def wrap_dek(self, tenant_id: UUID, plaintext_dek: bytes) -> bytes:
        url = f"{self._vault_addr}/v1/{self._mount_path}/encrypt/{self._key_name}"
        payload = {
            "plaintext": base64.b64encode(plaintext_dek).decode("ascii"),
            "context": base64.b64encode(str(tenant_id).encode("utf-8")).decode("ascii"),
        }
        data = await self._post_vault(url, payload)
        ciphertext = data.get("ciphertext")
        if not isinstance(ciphertext, str) or not ciphertext:
            raise KeyWrappingError("Vault Transit encrypt response missing ciphertext")
        return ciphertext.encode("utf-8")

    async def unwrap_dek(self, tenant_id: UUID, wrapped_dek: bytes) -> bytes:
        url = f"{self._vault_addr}/v1/{self._mount_path}/decrypt/{self._key_name}"
        payload = {
            "ciphertext": wrapped_dek.decode("utf-8"),
            "context": base64.b64encode(str(tenant_id).encode("utf-8")).decode("ascii"),
        }
        data = await self._post_vault(url, payload)
        plaintext_b64 = data.get("plaintext")
        if not isinstance(plaintext_b64, str) or not plaintext_b64:
            raise KeyWrappingError("Vault Transit decrypt response missing plaintext")
        return base64.b64decode(plaintext_b64.encode("ascii"))

    async def _post_vault(self, url: str, payload: Mapping[str, str]) -> dict[str, object]:
        headers = {
            "X-Vault-Token": self._vault_token,
            "Content-Type": "application/json",
        }
        try:
            if self._client is not None:
                resp = await self._client.post(url, json=dict(payload), headers=headers)
            else:
                async with httpx.AsyncClient(timeout=8.0) as client:
                    resp = await client.post(url, json=dict(payload), headers=headers)
        except httpx.HTTPError as exc:
            raise KeyWrappingError(f"Vault Transit HTTP error: {exc}") from exc

        if resp.status_code < 200 or resp.status_code >= 300:
            raise KeyWrappingError(f"Vault Transit returned HTTP {resp.status_code}")

        parsed = resp.json()
        if not isinstance(parsed, dict):
            raise KeyWrappingError("Vault Transit response must be a JSON object")
        data_obj = parsed.get("data")
        if not isinstance(data_obj, dict):
            raise KeyWrappingError("Vault Transit response missing 'data' object")
        return {str(k): v for k, v in data_obj.items()}


def _hmac_sha256(key: bytes, message: str) -> bytes:
    return hmac.new(key, message.encode("utf-8"), hashlib.sha256).digest()


class AwsKmsEnvelopeProvider(KeyWrappingProvider):
    def __init__(
        self,
        *,
        key_id: str,
        region: str = "eu-west-2",
        access_key_id: str = "",
        secret_access_key: str = "",
        session_token: str | None = None,
        endpoint_url: str | None = None,
        http_client: httpx.AsyncClient | None = None,
    ) -> None:
        if not key_id.strip():
            raise ValueError("key_id is required for AWS KMS provider")
        self._key_id = key_id.strip()
        self._region = region.strip()
        self._access_key_id = (
            access_key_id.strip() or os.environ.get("AWS_ACCESS_KEY_ID", "local-akid")
        )
        self._secret_access_key = (
            secret_access_key.strip() or os.environ.get("AWS_SECRET_ACCESS_KEY", "local-secret")
        )
        self._session_token = session_token or os.environ.get("AWS_SESSION_TOKEN")
        self._endpoint_url = (
            endpoint_url.strip().rstrip("/")
            if endpoint_url and endpoint_url.strip()
            else f"https://kms.{self._region}.amazonaws.com"
        )
        self._client = http_client

    @property
    def provider_name(self) -> str:
        return "aws_kms"

    async def wrap_dek(self, tenant_id: UUID, plaintext_dek: bytes) -> bytes:
        body: dict[str, object] = {
            "KeyId": self._key_id,
            "Plaintext": base64.b64encode(plaintext_dek).decode("ascii"),
            "EncryptionContext": {"tenant_id": str(tenant_id)},
        }
        parsed = await self._call_kms("TrentService.Encrypt", body)
        blob_b64 = parsed.get("CiphertextBlob")
        if not isinstance(blob_b64, str) or not blob_b64:
            raise KeyWrappingError("AWS KMS Encrypt response missing CiphertextBlob")
        return base64.b64decode(blob_b64.encode("ascii"))

    async def unwrap_dek(self, tenant_id: UUID, wrapped_dek: bytes) -> bytes:
        body: dict[str, object] = {
            "KeyId": self._key_id,
            "CiphertextBlob": base64.b64encode(wrapped_dek).decode("ascii"),
            "EncryptionContext": {"tenant_id": str(tenant_id)},
        }
        parsed = await self._call_kms("TrentService.Decrypt", body)
        plain_b64 = parsed.get("Plaintext")
        if not isinstance(plain_b64, str) or not plain_b64:
            raise KeyWrappingError("AWS KMS Decrypt response missing Plaintext")
        return base64.b64decode(plain_b64.encode("ascii"))

    async def _call_kms(self, target: str, payload: Mapping[str, object]) -> dict[str, object]:
        raw_body = json.dumps(dict(payload), separators=(",", ":")).encode("utf-8")
        headers = self._sign_sigv4(target=target, raw_body=raw_body)
        try:
            if self._client is not None:
                resp = await self._client.post(
                    f"{self._endpoint_url}/",
                    content=raw_body,
                    headers=headers,
                )
            else:
                async with httpx.AsyncClient(timeout=8.0) as client:
                    resp = await client.post(
                        f"{self._endpoint_url}/",
                        content=raw_body,
                        headers=headers,
                    )
        except httpx.HTTPError as exc:
            raise KeyWrappingError(f"AWS KMS HTTP error: {exc}") from exc

        if resp.status_code < 200 or resp.status_code >= 300:
            raise KeyWrappingError(f"AWS KMS returned HTTP {resp.status_code}: {resp.text}")

        parsed = resp.json()
        if not isinstance(parsed, dict):
            raise KeyWrappingError("AWS KMS returned non-object JSON payload")
        return {str(k): v for k, v in parsed.items()}

    def _sign_sigv4(self, *, target: str, raw_body: bytes) -> dict[str, str]:
        now = datetime.now(UTC)
        amz_date = now.strftime("%Y%m%dT%H%M%SZ")
        date_stamp = now.strftime("%Y%m%d")
        parsed_url = urlparse(self._endpoint_url)
        host = parsed_url.netloc

        payload_hash = hashlib.sha256(raw_body).hexdigest()
        canonical_headers = (
            f"content-type:application/x-amz-json-1.1\n"
            f"host:{host}\n"
            f"x-amz-date:{amz_date}\n"
            f"x-amz-target:{target}\n"
        )
        signed_headers = "content-type;host;x-amz-date;x-amz-target"
        canonical_request = (
            f"POST\n/\n\n{canonical_headers}\n{signed_headers}\n{payload_hash}"
        )

        credential_scope = f"{date_stamp}/{self._region}/kms/aws4_request"
        string_to_sign = (
            f"AWS4-HMAC-SHA256\n{amz_date}\n{credential_scope}\n"
            f"{hashlib.sha256(canonical_request.encode('utf-8')).hexdigest()}"
        )

        k_date = _hmac_sha256(f"AWS4{self._secret_access_key}".encode(), date_stamp)
        k_region = _hmac_sha256(k_date, self._region)
        k_service = _hmac_sha256(k_region, "kms")
        k_signing = _hmac_sha256(k_service, "aws4_request")
        signature = hmac.new(
            k_signing,
            string_to_sign.encode("utf-8"),
            hashlib.sha256,
        ).hexdigest()

        auth_header = (
            f"AWS4-HMAC-SHA256 Credential={self._access_key_id}/{credential_scope}, "
            f"SignedHeaders={signed_headers}, Signature={signature}"
        )
        headers = {
            "Content-Type": "application/x-amz-json-1.1",
            "Host": host,
            "X-Amz-Date": amz_date,
            "X-Amz-Target": target,
            "Authorization": auth_header,
        }
        if self._session_token:
            headers["X-Amz-Security-Token"] = self._session_token
        return headers
