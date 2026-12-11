package entities

type ActivePolicyModule struct {
	PolicyID        string
	PolicyName      string
	EnforcementMode string
	VersionID       string
	VersionNum      int
	CompiledRego    string
}
