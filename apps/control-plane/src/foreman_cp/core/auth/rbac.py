from collections.abc import Callable, Coroutine
from typing import Annotated, Any
from uuid import UUID

from fastapi import Depends, Header, HTTPException, Request, status

from foreman_cp.core.auth.jwt_verifier import (
    JwtTokenVerifier,
    JwtVerificationError,
    JwtVerifierConfig,
)
from foreman_cp.core.auth.principal import VALID_ROLES, AuthenticatedPrincipal, Role


def get_jwt_verifier(request: Request) -> JwtTokenVerifier:
    verifier: JwtTokenVerifier | None = getattr(request.app.state, "jwt_verifier", None)
    if verifier is None:
        return JwtTokenVerifier(JwtVerifierConfig())
    return verifier


def get_allow_dev_header_auth(request: Request) -> bool:
    allowed: bool = getattr(request.app.state, "allow_dev_header_auth", True)
    return allowed


async def get_current_principal(
    request: Request,
    authorization: Annotated[str | None, Header(alias="Authorization")] = None,
    x_tenant_id: Annotated[str | None, Header(alias="X-Tenant-ID")] = None,
    x_user_role: Annotated[str | None, Header(alias="X-User-Role")] = None,
    x_user_email: Annotated[str | None, Header(alias="X-User-Email")] = None,
) -> AuthenticatedPrincipal:
    if authorization and authorization.strip():
        parts = authorization.strip().split(" ", 1)
        if len(parts) != 2 or parts[0].lower() != "bearer" or not parts[1].strip():
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Authorization header must use 'Bearer <token>' format",
            )
        verifier = get_jwt_verifier(request)
        try:
            principal = verifier.verify(parts[1].strip())
        except JwtVerificationError as exc:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail=exc.message,
            ) from exc

        if x_tenant_id and x_tenant_id.strip():
            try:
                header_tenant = UUID(x_tenant_id.strip())
            except ValueError as exc:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="X-Tenant-ID header must be a valid UUID",
                ) from exc
            if header_tenant != principal.tenant_id:
                raise HTTPException(
                    status_code=status.HTTP_403_FORBIDDEN,
                    detail="X-Tenant-ID header does not match verified JWT tenant_id",
                )
        return principal

    if not get_allow_dev_header_auth(request):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Missing Authorization Bearer token",
        )

    if not x_tenant_id or not x_tenant_id.strip():
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Missing Authorization Bearer token or X-Tenant-ID header",
        )
    try:
        tenant_id = UUID(x_tenant_id.strip())
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="X-Tenant-ID header must be a valid UUID",
        ) from exc

    raw_role = (x_user_role or "admin").strip().lower()
    if raw_role not in VALID_ROLES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid X-User-Role '{raw_role}'; expected one of {VALID_ROLES}",
        )
    role: Role = raw_role
    email = (x_user_email or "local-dev@foreman.local").strip()

    return AuthenticatedPrincipal(
        user_id="00000000-0000-0000-0000-000000000000",
        tenant_id=tenant_id,
        email=email,
        role=role,
        auth_method="dev_header",
    )


CurrentPrincipalDep = Annotated[AuthenticatedPrincipal, Depends(get_current_principal)]


def require_roles(
    *allowed_roles: Role,
) -> Callable[[CurrentPrincipalDep], Coroutine[Any, Any, AuthenticatedPrincipal]]:
    async def _guard(principal: CurrentPrincipalDep) -> AuthenticatedPrincipal:
        if principal.role not in allowed_roles:
            allowed_list = ", ".join(allowed_roles)
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=(
                    f"Role '{principal.role}' is not permitted for this operation "
                    f"(requires: {allowed_list})"
                ),
            )
        return principal

    return _guard
