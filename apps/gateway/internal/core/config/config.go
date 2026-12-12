package config

import (
	"os"

	"github.com/joho/godotenv"
)

type Config struct {
	AppEnv              string
	DataResidencyRegion string
	GatewayPort         string
	DatabaseURL         string
	RedisURL            string
	LocalVaultMasterKey string
	DashboardURL        string
}

func Load() Config {
	_ = godotenv.Load("../../.env")
	_ = godotenv.Load(".env")

	return Config{
		AppEnv:              getEnv("APP_ENV", "local"),
		DataResidencyRegion: getEnv("DATA_RESIDENCY_REGION", "eu-west-2"),
		GatewayPort:         getEnv("GATEWAY_PORT", "8080"),
		DatabaseURL:         getEnv("DATABASE_URL", "postgresql://foreman_app:foreman_local_dev_pw@localhost:15432/foreman"),
		RedisURL:            getEnv("REDIS_URL", "redis://localhost:16379/0"),
		LocalVaultMasterKey: getEnv("LOCAL_VAULT_MASTER_KEY", "MDEyMzQ1Njc4OWFiY2RlZjAxMjM0NTY3ODlhYmNkZWY="),
		DashboardURL:        getEnv("DASHBOARD_URL", "http://localhost:3000"),
	}
}

func getEnv(key string, fallback string) string {
	if val, ok := os.LookupEnv(key); ok && val != "" {
		return val
	}
	return fallback
}
