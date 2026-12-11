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
	healthrepo "foreman/gateway/internal/features/health/data/repositories"
	healthhttp "foreman/gateway/internal/features/health/delivery/http"
	healthuc "foreman/gateway/internal/features/health/domain/usecases/impl"
)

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

	healthRepository := healthrepo.NewHealthRepositoryImpl(pgPool, redisClient)
	checkHealthUseCase := healthuc.NewCheckSystemHealthUseCaseImpl(healthRepository, cfg.DataResidencyRegion)
	healthHandler := healthhttp.NewHealthHandler(checkHealthUseCase)

	router := chi.NewRouter()
	router.Use(middleware.RequestID)
	router.Use(middleware.RealIP)
	router.Use(middleware.Recoverer)
	router.Use(middleware.Timeout(10 * time.Second))

	healthHandler.RegisterRoutes(router)

	addr := fmt.Sprintf(":%s", cfg.GatewayPort)
	srv := &http.Server{
		Addr:              addr,
		Handler:           router,
		ReadHeaderTimeout: 5 * time.Second,
	}

	go func() {
		logger.Info("foreman-gateway listening", "addr", addr, "region", cfg.DataResidencyRegion)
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
