package dtos

type ActivePolicyDto struct {
	PolicyID        string `json:"policy_id"`
	PolicyName      string `json:"policy_name"`
	EnforcementMode string `json:"enforcement_mode"`
	VersionID       string `json:"version_id"`
	VersionNum      int    `json:"version_num"`
	CompiledRego    string `json:"compiled_rego"`
}
