from foreman_cp.core.policy.impl.deterministic_rego_compiler import DeterministicRegoCompiler
from foreman_cp.core.result.result import Failure, Success
from foreman_cp.features.policies.domain.entities.policy_entities import PolicyRuleClause


def test_compiles_multi_clause_english_prompt_to_rego() -> None:
    compiler = DeterministicRegoCompiler()
    res = compiler.compile_to_rego(
        english_prompt="Hold stripe payouts over 5000 and block delete operations",
        explicit_clauses=[],
    )

    assert isinstance(res, Success)
    assert "package foreman.policy" in res.value
    assert "import rego.v1" in res.value
    assert "hold_reasons contains msg if" in res.value
    assert "block_reasons contains msg if" in res.value
    assert "to_number(input.payload.amount) > 5000.0" in res.value
    assert '"delete"' in res.value


def test_compiles_explicit_rule_clauses() -> None:
    compiler = DeterministicRegoCompiler()
    clauses = [
        PolicyRuleClause(
            effect="BLOCK",
            field_path="payload.country",
            operator="==",
            threshold_value="KP",
            target_system="stripe",
            reason="Blocked sanctioned jurisdiction",
        )
    ]

    res = compiler.compile_to_rego(english_prompt="Sanctions check", explicit_clauses=clauses)

    assert isinstance(res, Success)
    assert 'input.payload.country == "KP"' in res.value
    assert '"Blocked sanctioned jurisdiction"' in res.value


def test_returns_compile_error_when_no_rules_extracted() -> None:
    compiler = DeterministicRegoCompiler()
    res = compiler.compile_to_rego(
        english_prompt="Be careful with production systems please",
        explicit_clauses=[],
    )

    assert isinstance(res, Failure)
    assert res.error.code == "POLICY_COMPILE_ERROR"
