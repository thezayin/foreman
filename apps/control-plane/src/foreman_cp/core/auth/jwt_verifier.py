import base64
import hashlib
import hmac
import json
import time
from dataclasses import dataclass
from typing import Any
from uuid import UUID

from cryptography.exceptions import InvalidSignature
from cryptography.hazmat.primitives import hashes, serialization
from cryptography.hazmat.primitives.asymmetric import padding, rsa

from foreman_cp.core.auth.principal import VALID_ROLES, AuthenticatedPrincipal, Role


class JwtVerificationError(Exception):
    def __init__(self, message: str) -> None:
        super().__init__(message)
        self.message = message


def _b64url_decode(segment: str) -> bytes:
    padded = segment + "=" * ((4 - len(segment) % 4) % 4)
    try:
        return base64.urlsafe_b64decode(padded.encode("ascii"))
    except Exception as exc:
        raise JwtVerificationError("Invalid base64url encoding in JWT") from exc


def _b64url_encode(raw: bytes) -> str:
    return base64.urlsafe_b64encode(raw).rstrip(b"=").decode("ascii")


def mint_hs256_jwt(claims: dict[str, Any], secret: str) -> str:
    header = {"alg": "HS256", "typ": "JWT"}
    header_b64 = _b64url_encode(json.dumps(header, separators=(",", ":")).encode("utf-8"))
    payload_b64 = _b64url_encode(json.dumps(claims, separators=(",", ":")).encode("utf-8"))
    signing_input = f"{header_b64}.{payload_b64}".encode("ascii")
    sig = hmac.new(secret.encode("utf-8"), signing_input, hashlib.sha256).digest()
    return f"{header_b64}.{payload_b64}.{_b64url_encode(sig)}"


@dataclass(frozen=True)
class JwtVerifierConfig:
    hs256_secret: str | None = None
    rsa_public_key_pem: str | None = None
    expected_issuer: str | None = None
    expected_audience: str | None = None
    clock_skew_seconds: int = 30


class JwtTokenVerifier:
    def __init__(self, config: JwtVerifierConfig) -> None:
        self._config = config
        self._rsa_key: rsa.RSAPublicKey | None = None
        if config.rsa_public_key_pem and config.rsa_public_key_pem.strip():
            loaded = serialization.load_pem_public_key(
                config.rsa_public_key_pem.strip().encode("utf-8")
            )
            if not isinstance(loaded, rsa.RSAPublicKey):
                raise ValueError("Configured JWT public key must be an RSA public key")
            self._rsa_key = loaded

    def verify(self, token: str) -> AuthenticatedPrincipal:
        parts = token.strip().split(".")
        if len(parts) != 3:
            raise JwtVerificationError("JWT must contain exactly 3 dot-separated segments")

        header_b64, payload_b64, sig_b64 = parts
        try:
            header_obj = json.loads(_b64url_decode(header_b64).decode("utf-8"))
            claims_obj = json.loads(_b64url_decode(payload_b64).decode("utf-8"))
        except Exception as exc:
            raise JwtVerificationError("Malformed JSON in JWT header or payload") from exc

        if not isinstance(header_obj, dict) or not isinstance(claims_obj, dict):
            raise JwtVerificationError("JWT header and payload must be JSON objects")

        alg = header_obj.get("alg")
        signing_input = f"{header_b64}.{payload_b64}".encode("ascii")
        signature = _b64url_decode(sig_b64)

        if alg == "HS256":
            self._verify_hs256(signing_input, signature)
        elif alg == "RS256":
            self._verify_rs256(signing_input, signature)
        else:
            raise JwtVerificationError(f"Unsupported JWT signing algorithm '{alg}'")

        self._validate_temporal_and_audience_claims(claims_obj)
        return self._extract_principal(claims_obj)

    def _verify_hs256(self, signing_input: bytes, signature: bytes) -> None:
        secret = (self._config.hs256_secret or "").strip()
        if not secret:
            raise JwtVerificationError("HS256 verification is not configured")
        expected = hmac.new(secret.encode("utf-8"), signing_input, hashlib.sha256).digest()
        if not hmac.compare_digest(expected, signature):
            raise JwtVerificationError("Invalid HS256 JWT signature")

    def _verify_rs256(self, signing_input: bytes, signature: bytes) -> None:
        if self._rsa_key is None:
            raise JwtVerificationError("RS256 public key verification is not configured")
        try:
            self._rsa_key.verify(
                signature,
                signing_input,
                padding.PKCS1v15(),
                hashes.SHA256(),
            )
        except InvalidSignature as exc:
            raise JwtVerificationError("Invalid RS256 JWT signature") from exc

    def _validate_temporal_and_audience_claims(self, claims: dict[str, Any]) -> None:
        now = int(time.time())
        skew = self._config.clock_skew_seconds

        exp = claims.get("exp")
        if exp is None or not isinstance(exp, (int, float)):
            raise JwtVerificationError("JWT missing required 'exp' claim")
        if int(exp) + skew < now:
            raise JwtVerificationError("JWT has expired")

        nbf = claims.get("nbf")
        if nbf is not None:
            if not isinstance(nbf, (int, float)):
                raise JwtVerificationError("JWT 'nbf' claim must be numeric")
            if int(nbf) - skew > now:
                raise JwtVerificationError("JWT is not yet valid ('nbf')")

        if self._config.expected_issuer:
            if claims.get("iss") != self._config.expected_issuer:
                raise JwtVerificationError("JWT issuer ('iss') mismatch")

        if self._config.expected_audience:
            aud = claims.get("aud")
            valid_aud = (
                aud == self._config.expected_audience
                if isinstance(aud, str)
                else isinstance(aud, list) and self._config.expected_audience in aud
            )
            if not valid_aud:
                raise JwtVerificationError("JWT audience ('aud') mismatch")

    @staticmethod
    def _extract_principal(claims: dict[str, Any]) -> AuthenticatedPrincipal:
        raw_tenant = (
            claims.get("tenant_id")
            or claims.get("https://foreman.dev/tenant_id")
            or claims.get("org_id")
        )
        if not isinstance(raw_tenant, str) or not raw_tenant.strip():
            raise JwtVerificationError("JWT missing required 'tenant_id' claim")
        try:
            tenant_id = UUID(raw_tenant.strip())
        except ValueError as exc:
            raise JwtVerificationError("JWT 'tenant_id' claim must be a valid UUID") from exc

        raw_role = claims.get("role") or claims.get("https://foreman.dev/role") or "viewer"
        if not isinstance(raw_role, str) or raw_role not in VALID_ROLES:
            raise JwtVerificationError(f"JWT contains unsupported role '{raw_role}'")
        role: Role = raw_role

        sub = claims.get("sub")
        user_id = str(sub).strip() if isinstance(sub, str) and sub.strip() else str(tenant_id)
        raw_email = claims.get("email") or claims.get("preferred_username")
        email = (
            str(raw_email).strip()
            if isinstance(raw_email, str) and raw_email.strip()
            else f"{user_id}@jwt.foreman"
        )

        return AuthenticatedPrincipal(
            user_id=user_id,
            tenant_id=tenant_id,
            email=email,
            role=role,
            auth_method="jwt",
        )
