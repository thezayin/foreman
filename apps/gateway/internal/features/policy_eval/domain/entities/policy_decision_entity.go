package entities

type PolicyDecisionEntity struct {
	Decision        string
	Reasons         []string
	MatchedPolicyID *string
}
