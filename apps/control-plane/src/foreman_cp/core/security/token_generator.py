from abc import ABC, abstractmethod
from dataclasses import dataclass


@dataclass(frozen=True)
class MintedAgentToken:
    plaintext_token: str
    token_hash: str
    token_prefix: str


class AgentTokenGenerator(ABC):
    @abstractmethod
    def mint(self) -> MintedAgentToken:
        raise NotImplementedError
