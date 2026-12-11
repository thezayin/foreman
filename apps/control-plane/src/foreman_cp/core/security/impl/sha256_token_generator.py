import hashlib
import secrets

from foreman_cp.core.security.token_generator import AgentTokenGenerator, MintedAgentToken


class Sha256AgentTokenGenerator(AgentTokenGenerator):
    PREFIX = "fm_agt_live_"

    def mint(self) -> MintedAgentToken:
        secret_part = secrets.token_urlsafe(32)
        plaintext = f"{self.PREFIX}{secret_part}"
        token_hash = hashlib.sha256(plaintext.encode("utf-8")).hexdigest()
        token_prefix = f"{self.PREFIX}{secret_part[:6]}"
        return MintedAgentToken(
            plaintext_token=plaintext,
            token_hash=token_hash,
            token_prefix=token_prefix,
        )
