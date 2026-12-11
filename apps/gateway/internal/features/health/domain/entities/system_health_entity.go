package entities

import "time"

type DependencyStatus struct {
	Name      string
	Healthy   bool
	LatencyMs int64
	Detail    string
}

type SystemHealthEntity struct {
	Service      string
	Status       string
	Region       string
	Dependencies []DependencyStatus
	CheckedAt    time.Time
}
