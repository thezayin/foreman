package security

type SSRFGuard interface {
	ValidateTargetURL(rawURL string) error
}
