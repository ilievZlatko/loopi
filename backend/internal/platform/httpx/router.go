// Package httpx wires up HTTP routing and shared request and response helpers.
package httpx

import (
	"log/slog"
	"net/http"
	"time"

	"github.com/go-chi/chi/v5"
	"github.com/go-chi/chi/v5/middleware"

	"loopi/backend/internal/api"
)

// NewRouter serves the API contract under /v1. Extra middlewares run on every
// request, after logging and panic recovery.
func NewRouter(logger *slog.Logger, server api.ServerInterface, middlewares ...func(http.Handler) http.Handler) http.Handler {
	r := chi.NewRouter()
	r.Use(middleware.RequestID, requestLogger(logger), middleware.Recoverer)
	r.Use(middlewares...)

	r.NotFound(func(w http.ResponseWriter, _ *http.Request) {
		Error(w, http.StatusNotFound, "not_found", "Resource not found.")
	})
	r.MethodNotAllowed(func(w http.ResponseWriter, _ *http.Request) {
		Error(w, http.StatusMethodNotAllowed, "method_not_allowed", "Method not allowed.")
	})

	api.HandlerWithOptions(server, api.ChiServerOptions{
		BaseURL:    "/v1",
		BaseRouter: r,
		ErrorHandlerFunc: func(w http.ResponseWriter, _ *http.Request, _ error) {
			Error(w, http.StatusBadRequest, "invalid_request", "A parameter is missing or malformed.")
		},
	})
	return r
}

// System serves the endpoints that are not part of any module.
type System struct{}

// GetHealth reports that the API is running.
func (System) GetHealth(w http.ResponseWriter, _ *http.Request) {
	JSON(w, http.StatusOK, api.Health{Status: "ok"})
}

// requestLogger logs one line per request. It records the path but not the
// query string, which can carry locations.
func requestLogger(logger *slog.Logger) func(http.Handler) http.Handler {
	return func(next http.Handler) http.Handler {
		return http.HandlerFunc(func(w http.ResponseWriter, req *http.Request) {
			start := time.Now()
			wrapped := middleware.NewWrapResponseWriter(w, req.ProtoMajor)
			next.ServeHTTP(wrapped, req)
			logger.Info("request",
				"id", middleware.GetReqID(req.Context()),
				"method", req.Method,
				"path", req.URL.Path,
				"status", wrapped.Status(),
				"duration_ms", time.Since(start).Milliseconds(),
			)
		})
	}
}
