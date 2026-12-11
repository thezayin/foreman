import json
import re
from typing import Literal

from foreman_cp.core.policy.policy_compiler import PolicyCompiler
from foreman_cp.core.result.result import Failure, Result, Success
from foreman_cp.features.policies.domain.entities.policy_entities import PolicyRuleClause
from foreman_cp.features.policies.domain.errors.policy_errors import PolicyCompileError

AMOUNT_PATTERN = re.compile(
    r"\b(block|hold)\b.*?\b(?:over|above|greater than|exceeding|>|>=)\s*[$£€]?\s*(\d+(?:\.\d+)?)",
    re.IGNORECASE,
)
KEYWORD_BLOCK_PATTERN = re.compile(
    r"\b(block|hold)\b.*?\b(delete|drop|transfer|payout|wire|refund|export)\b",
    re.IGNORECASE,
)
SYSTEM_PATTERN = re.compile(
    r"\b(stripe|openai|anthropic|slack|github|postgres|hubspot|salesforce)\b",
    re.IGNORECASE,
)


class DeterministicRegoCompiler(PolicyCompiler):
    def compile_to_rego(
        self,
        english_prompt: str,
        explicit_clauses: list[PolicyRuleClause],
    ) -> Result[str]:
        clauses = list(explicit_clauses)
        if not clauses:
            clauses = self._parse_english_prompt(english_prompt)

        if not clauses:
            return Failure(
                PolicyCompileError(
                    "Could not extract deterministic rules from prompt. "
                    "Specify thresholds (e.g. 'Hold stripe payouts over 5000') "
                    "or pass explicit rule clauses."
                )
            )

        lines: list[str] = [
            "package foreman.policy",
            "",
            "import rego.v1",
            "",
            'default decision := "ALLOW"',
            "",
            'decision := "BLOCK" if {',
            "\tcount(block_reasons) > 0",
            "}",
            "",
            'decision := "HOLD" if {',
            "\tcount(block_reasons) == 0",
            "\tcount(hold_reasons) > 0",
            "}",
            "",
            "matched_reasons := [msg | some msg in all_reasons]",
            "",
            "all_reasons contains msg if {",
            "\tsome msg in block_reasons",
            "}",
            "",
            "all_reasons contains msg if {",
            "\tsome msg in hold_reasons",
            "}",
            "",
            "block_reasons contains msg if {",
            "\tfalse",
            '\tmsg := ""',
            "}",
            "",
            "hold_reasons contains msg if {",
            "\tfalse",
            '\tmsg := ""',
            "}",
        ]

        for clause in clauses:
            target_set = "block_reasons" if clause.effect == "BLOCK" else "hold_reasons"
            reason_text = clause.reason.strip() or (
                f"{clause.effect}: {clause.field_path} {clause.operator} {clause.threshold_value}"
            )
            reason_literal = json.dumps(reason_text)

            lines.append("")
            lines.append(f"{target_set} contains msg if {{")

            if clause.target_system:
                sys_literal = json.dumps(clause.target_system.strip().lower())
                lines.append(f"\tlower(input.target_system) == {sys_literal}")

            if clause.tool_contains:
                tool_literal = json.dumps(clause.tool_contains.strip().lower())
                lines.append(f"\tcontains(lower(input.tool_name), {tool_literal})")

            field_expr = self._build_field_expr(clause.field_path)
            if clause.operator == "contains":
                val_literal = json.dumps(str(clause.threshold_value).lower())
                lines.append(f'\tcontains(lower(sprintf("%v", [{field_expr}])), {val_literal})')
            elif isinstance(clause.threshold_value, (int, float)):
                lines.append(f"\tto_number({field_expr}) {clause.operator} {clause.threshold_value}")
            else:
                val_literal = json.dumps(clause.threshold_value)
                lines.append(f"\t{field_expr} {clause.operator} {val_literal}")

            lines.append(f"\tmsg := {reason_literal}")
            lines.append("}")

        return Success("\n".join(lines) + "\n")

    def _parse_english_prompt(self, prompt: str) -> list[PolicyRuleClause]:
        extracted: list[PolicyRuleClause] = []
        system_match = SYSTEM_PATTERN.search(prompt)
        detected_system = system_match.group(1).lower() if system_match else None

        segments = re.split(r"\b(?:and|;|\.)\b", prompt, flags=re.IGNORECASE)
        for segment in segments:
            clean_seg = segment.strip()
            if not clean_seg:
                continue

            amount_match = AMOUNT_PATTERN.search(clean_seg)
            if amount_match:
                effect_raw = amount_match.group(1).upper()
                effect: Literal["HOLD", "BLOCK"] = "BLOCK" if effect_raw == "BLOCK" else "HOLD"
                threshold = float(amount_match.group(2))
                seg_sys_match = SYSTEM_PATTERN.search(clean_seg)
                seg_sys = seg_sys_match.group(1).lower() if seg_sys_match else detected_system
                extracted.append(
                    PolicyRuleClause(
                        effect=effect,
                        field_path="payload.amount",
                        operator=">",
                        threshold_value=threshold,
                        target_system=seg_sys,
                        reason=f"{effect} rule triggered: amount exceeds {threshold:g}",
                    )
                )
                continue

            kw_match = KEYWORD_BLOCK_PATTERN.search(clean_seg)
            if kw_match:
                effect_raw = kw_match.group(1).upper()
                kw_effect: Literal["HOLD", "BLOCK"] = "BLOCK" if effect_raw == "BLOCK" else "HOLD"
                action_kw = kw_match.group(2).lower()
                seg_sys_match = SYSTEM_PATTERN.search(clean_seg)
                seg_sys = seg_sys_match.group(1).lower() if seg_sys_match else detected_system
                extracted.append(
                    PolicyRuleClause(
                        effect=kw_effect,
                        field_path="tool_name",
                        operator="contains",
                        threshold_value=action_kw,
                        target_system=seg_sys,
                        reason=f"{kw_effect} rule triggered: tool matches '{action_kw}'",
                    )
                )

        return extracted

    @staticmethod
    def _build_field_expr(field_path: str) -> str:
        clean = field_path.strip()
        if clean.startswith("input."):
            return clean
        parts = [p for p in clean.split(".") if p]
        if not parts:
            return "input"
        return "input." + ".".join(parts)
