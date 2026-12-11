from abc import ABC, abstractmethod
from dataclasses import dataclass


@dataclass(frozen=True)
class ReplayHttpResponse:
    status_code: int
    body_text: str


class ReplayForwarderRepository(ABC):
    @abstractmethod
    async def replay_request(
        self,
        method: str,
        upstream_base_url: str,
        request_path: str,
        raw_query: str,
        auth_header_name: str,
        auth_scheme: str,
        plaintext_secret: str,
        raw_body: str,
    ) -> ReplayHttpResponse:
        raise NotImplementedError
