package security

import (
	"errors"
	"fmt"
	"net"
	"net/url"
)

type HttpSSRFGuard struct {
	allowLoopback bool
}

func NewHttpSSRFGuard(allowLoopback bool) *HttpSSRFGuard {
	return &HttpSSRFGuard{allowLoopback: allowLoopback}
}

func (g *HttpSSRFGuard) ValidateTargetURL(rawURL string) error {
	parsed, err := url.Parse(rawURL)
	if err != nil {
		return fmt.Errorf("invalid target url: %w", err)
	}
	if parsed.Scheme != "http" && parsed.Scheme != "https" {
		return fmt.Errorf("unsupported url scheme: %s", parsed.Scheme)
	}

	host := parsed.Hostname()
	if host == "" {
		return errors.New("target url missing hostname")
	}

	ips, err := net.LookupIP(host)
	if err != nil {
		return fmt.Errorf("resolve host %s: %w", host, err)
	}

	for _, ip := range ips {
		if ip.IsLinkLocalUnicast() || ip.IsLinkLocalMulticast() || ip.IsUnspecified() {
			return fmt.Errorf("blocked link-local or unspecified target IP: %s", ip.String())
		}
		if !g.allowLoopback && (ip.IsLoopback() || ip.IsPrivate()) {
			return fmt.Errorf("blocked private or loopback target IP in non-local env: %s", ip.String())
		}
	}

	return nil
}
