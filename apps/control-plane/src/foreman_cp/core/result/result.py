from dataclasses import dataclass

from foreman_cp.core.errors.domain_error import DomainError


@dataclass(frozen=True)
class Success[T]:
    value: T


@dataclass(frozen=True)
class Failure:
    error: DomainError


type Result[T] = Success[T] | Failure
