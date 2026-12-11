from dataclasses import dataclass
from typing import Generic, TypeVar

from foreman_cp.core.errors.domain_error import DomainError

T = TypeVar("T")


@dataclass(frozen=True)
class Success(Generic[T]):
    value: T


@dataclass(frozen=True)
class Failure:
    error: DomainError


Result = Success[T] | Failure
