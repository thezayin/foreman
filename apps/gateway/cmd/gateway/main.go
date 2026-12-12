package main

import (
	"context"
	"fmt"
	"log/slog"
	"net/http"
	"os"
	"os/signal"
	"syscall"
	"time"

	"github.com/go-chi/chi/v5"
	"github.com/go-chi/chi/v5/middleware"

	"foreman/gateway/internal/core/config"
	"foreman/gateway/internal/core/database"
	"foreman/gateway/internal/core/security"
	budgetrepo "foreman/gateway/internal/features/budgets/data/repositories"
	budgetsvc "foreman/gateway/internal/features/budgets/domain/services/impl"
	budgetuc "foreman/gateway/internal/features/budgets/domain/usecases/impl"
	healthrepo "foreman/gateway/internal/features/health/data/repositories"
	healthhttp "foreman/gateway/internal/features/health/delivery/http"
	healthuc "foreman/gateway/internal/features/health/domain/usecases/impl"
	notifrepo "foreman/gateway/internal/features/notifications/data/repositories"
	policyrepo "foreman/gateway/internal/features/policy_eval/data/repositories"
	policyuc "foreman/gateway/internal/features/policy_eval/domain/usecases/impl"
	proxyrepo "foreman/gateway/internal/features/proxy/data/repositories"
	proxyhttp "foreman/gateway/internal/features/proxy/delivery/http"
	proxyuc "foreman/gateway/internal/features/proxy/domain/usecases/impl"
	vaultrepo "foreman/gateway/internal/features/vault/data/repositories"
	vaultuc "foreman/gateway/internal/features/vault/domain/usecases/impl"
)

func localCORSMiddleware(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Access-Control-Allow-Origin", "http://localhost:3000")
		w.Header().Set("Access-Control-Allow-Methods", "GET, POST, PUT, PATCH, DELETE, OPTIONS")
		w.Header().Set("Access-Control-Allow-Headers", "Content-Type, Authorization, X-Tenant-ID, X-User-Role, X-User-Email, X-Idempotency-Key")
		if r.Method == http.MethodOptions {
			w.WriteHeader(http.StatusNoContent)
			return
		}
		next.ServeHTTP(w, r)
	})
}

func buildEnvelopeCipher(cfg config.Config) (*security.AesGcmEnvelopeCipher, error) {
	switch cfg.KMSProvider {
	case "aws_kms":
		provider, err := security.NewAwsKmsKeyProvider(
			cfg.AWSKMSKeyID,
			cfg.AWSRegion,
			cfg.AWSAccessKeyID,
			cfg.AWSSecretAccessKey,
			cfg.AWSKMSEndpointURL,
			nil,
		)
		if err != nil {
			return nil, err
		}
		return security.NewProviderEnvelopeCipher(provider), nil
	case "vault_transit":
		provider, err := security.NewVaultTransitKeyProvider(
			cfg.VaultAddr,
			cfg.VaultToken,
			cfg.VaultTransitMount,
			cfg.VaultTransitKey,
			nil,
		)
		if err != nil {
			return nil, err
		}
		return security.NewProviderEnvelopeCipher(provider), nil
	default:
		return security.NewAesGcmEnvelopeCipher(cfg.LocalVaultMasterKey)
	}
}

func main() {
	logger := slog.New(slog.NewJSONHandler(os.Stdout, nil))
	slog.SetDefault(logger)

	cfg := config.Load()
	ctx := context.Background()

	pgPool, err := database.NewPostgresPool(ctx, cfg.DatabaseURL)
	if err != nil {
		logger.Error("failed to initialize postgres", "error", err)
		os.Exit(1)
	}
	defer pgPool.Close()

	redisClient, err := database.NewRedisClient(ctx, cfg.RedisURL)
	if err != nil {
		logger.Error("failed to initialize redis", "error", err)
		os.Exit(1)
	}
	defer func() { _ = redisClient.Close() }()

	cipher, err := buildEnvelopeCipher(cfg)
	if err != nil {
		logger.Error("failed to initialize vault cipher", "error", err)
		os.Exit(1)
	}

	tokenHasher := security.NewSha256TokenHasher()
	ssrfGuard := security.NewHttpSSRFGuard(cfg.AppEnv == "local")

	healthRepository := healthrepo.NewHealthRepositoryImpl(pgPool, redisClient)
	checkHealthUseCase := healthuc.NewCheckSystemHealthUseCaseImpl(healthRepository, cfg.DataResidencyRegion)
	healthHandler := healthhttp.NewHealthHandler(checkHealthUseCase)

	vaultRepository := vaultrepo.NewVaultRepositoryImpl(pgPool, cipher)
	resolveCredentialUseCase := vaultuc.NewResolveCredentialUseCaseImpl(vaultRepository)

	budgetRepository := budgetrepo.NewBudgetRepositoryImpl(pgPool)
	costEstimator := budgetsvc.NewDeterministicCostEstimatorImpl()
	checkBudgetUseCase := budgetuc.NewCheckAgentBudgetUseCaseImpl(budgetRepository, costEstimator)

	policyBundleRepo := policyrepo.NewPolicyBundleRepositoryImpl(pgPool, redisClient)
	policyEngineRepo := policyrepo.NewOpaRegoEngineRepositoryImpl()
	evalPolicyUseCase := policyuc.NewEvaluateRequestPolicyUseCaseImpl(policyBundleRepo, policyEngineRepo)

	notifChannelStore := notifrepo.NewCachedNotificationChannelStore(pgPool, redisClient)
	notifDispatcher := notifrepo.NewHTTPNotificationDispatcher(nil, logger)

	agentAuthRepo := proxyrepo.NewAgentAuthRepositoryImpl(pgPool, redisClient)
	auditLogRepo := proxyrepo.NewAuditLogRepositoryImpl(pgPool)
	ticketRepo := proxyrepo.NewApprovalTicketRepositoryImpl(pgPool, cipher)
	forwarderRepo := proxyrepo.NewHttpUpstreamForwarderRepositoryImpl()
	proxyUseCase := proxyuc.NewProxyAgentRequestUseCaseImpl(
		tokenHasher,
		ssrfGuard,
		agentAuthRepo,
		auditLogRepo,
		ticketRepo,
		forwarderRepo,
		resolveCredentialUseCase,
		evalPolicyUseCase,
		checkBudgetUseCase,
		notifChannelStore,
		notifDispatcher,
		cfg.DashboardURL,
	)
	proxyHandler := proxyhttp.NewProxyHandler(proxyUseCase)

	router := chi.NewRouter()
	router.Use(localCORSMiddleware)
	router.Use(middleware.RequestID)
	router.Use(middleware.RealIP)
	router.Use(middleware.Recoverer)
	router.Use(middleware.Timeout(65 * time.Second))

	healthHandler.RegisterRoutes(router)
	proxyHandler.RegisterRoutes(router)

	addr := fmt.Sprintf(":%s", cfg.GatewayPort)
	srv := &http.Server{
		Addr:              addr,
		Handler:           router,
		ReadHeaderTimeout: 5 * time.Second,
	}

	go func() {
		logger.Info(
			"foreman-gateway listening",
			"addr", addr,
			"region", cfg.DataResidencyRegion,
			"kms_provider", cipher.ProviderName(),
		)
		if serveErr := srv.ListenAndServe(); serveErr != nil && serveErr != http.ErrServerClosed {
			logger.Error("gateway server error", "error", serveErr)
			os.Exit(1)
		}
	}()

	stop := make(chan os.Signal, 1)
	signal.Notify(stop, syscall.SIGINT, syscall.SIGTERM)
	<-stop

	shutdownCtx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()
	_ = srv.Shutdown(shutdownCtx)
	logger.Info("foreman-gateway stopped cleanly")
}
