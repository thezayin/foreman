package http

import (
	"encoding/json"
	"net/http"

	"github.com/go-chi/chi/v5"

	"foreman/gateway/internal/features/health/data/mappers"
	"foreman/gateway/internal/features/health/domain/usecases"
)

type HealthHandler struct {
	checkHealthUseCase usecases.CheckSystemHealthUseCase
}

func NewHealthHandler(checkHealthUseCase usecases.CheckSystemHealthUseCase) *HealthHandler {
	return &HealthHandler{
		checkHealthUseCase: checkHealthUseCase,
	}
}

func (h *HealthHandler) RegisterRoutes(r chi.Router) {
	r.Get("/healthz", h.GetHealth)
}

func (h *HealthHandler) GetHealth(w http.ResponseWriter, r *http.Request) {
	res := h.checkHealthUseCase.Execute(r.Context())
	w.Header().Set("Content-Type", "application/json")

	if !res.IsSuccess {
		w.WriteHeader(http.StatusInternalServerError)
		_ = json.NewEncoder(w).Encode(map[string]string{
			"error": res.Err.Message,
		})
		return
	}

	dto := mappers.ToHealthResponseDto(res.Value)
	statusCode := http.StatusOK
	if dto.Status != "healthy" {
		statusCode = http.StatusServiceUnavailable
	}

	w.WriteHeader(statusCode)
	_ = json.NewEncoder(w).Encode(dto)
}
