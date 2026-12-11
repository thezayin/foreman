import asyncio
import json
import tempfile
from pathlib import Path
from typing import Any

from foreman_cp.core.result.result import Failure, Result, Success
from foreman_cp.features.policies.domain.entities.policy_entities import (
    PolicyDecision,
    PolicySimulationResult,
)
from foreman_cp.features.policies.domain.errors.policy_errors import PolicyCompileError
from foreman_cp.features.policies.domain.repositories.rego_verifier_repository import (
    RegoVerifierRepository,
)


class OpaCliRegoVerifierRepositoryImpl(RegoVerifierRepository):
    async def verify_rego_syntax(self, rego_source: str) -> Result[bool]:
        try:
            with tempfile.TemporaryDirectory(prefix="foreman_opa_check_") as tmp_dir:
                rego_file = Path(tmp_dir) / "policy.rego"
                rego_file.write_text(rego_source, encoding="utf-8")

                proc = await asyncio.create_subprocess_exec(
                    "opa",
                    "check",
                    str(rego_file),
                    stdout=asyncio.subprocess.PIPE,
                    stderr=asyncio.subprocess.PIPE,
                )
                _, stderr = await proc.communicate()
                if proc.returncode != 0:
                    err_msg = stderr.decode("utf-8", errors="replace").strip()
                    return Failure(PolicyCompileError("OPA syntax check failed", err_msg))
                return Success(True)
        except OSError as exc:
            return Failure(PolicyCompileError("Failed to invoke OPA CLI binary", str(exc)))

    async def simulate_rego(
        self,
        rego_source: str,
        sample_input: dict[str, Any],
    ) -> Result[PolicySimulationResult]:
        try:
            with tempfile.TemporaryDirectory(prefix="foreman_opa_eval_") as tmp_dir:
                tmp_path = Path(tmp_dir)
                rego_file = tmp_path / "policy.rego"
                input_file = tmp_path / "input.json"
                rego_file.write_text(rego_source, encoding="utf-8")
                input_file.write_text(json.dumps(sample_input), encoding="utf-8")

                proc = await asyncio.create_subprocess_exec(
                    "opa",
                    "eval",
                    "--format",
                    "json",
                    "--data",
                    str(rego_file),
                    "--input",
                    str(input_file),
                    "data.foreman.policy",
                    stdout=asyncio.subprocess.PIPE,
                    stderr=asyncio.subprocess.PIPE,
                )
                stdout, stderr = await proc.communicate()
                if proc.returncode != 0:
                    err_msg = stderr.decode("utf-8", errors="replace").strip()
                    return Failure(PolicyCompileError("OPA simulation failed", err_msg))

                parsed = json.loads(stdout.decode("utf-8"))
                results = parsed.get("result", [])
                if not results:
                    return Failure(PolicyCompileError("OPA evaluation returned empty result"))

                expressions = results[0].get("expressions", [])
                if not expressions:
                    return Failure(PolicyCompileError("OPA evaluation returned no expressions"))

                value = expressions[0].get("value", {})
                raw_decision = str(value.get("decision", "ALLOW")).upper()
                decision: PolicyDecision = (
                    "BLOCK"
                    if raw_decision == "BLOCK"
                    else "HOLD"
                    if raw_decision == "HOLD"
                    else "ALLOW"
                )
                raw_reasons = value.get("matched_reasons", [])
                reasons = [str(r) for r in raw_reasons] if isinstance(raw_reasons, list) else []

                return Success(
                    PolicySimulationResult(
                        decision=decision,
                        reasons=reasons,
                        evaluated_input=sample_input,
                    )
                )
        except (OSError, json.JSONDecodeError, KeyError, IndexError) as exc:
            return Failure(PolicyCompileError("Error parsing OPA simulation output", str(exc)))
