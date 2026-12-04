package users

import (
	"errors"
	"net/http"

	"loopi/backend/internal/api"
	"loopi/backend/internal/platform/authn"
	"loopi/backend/internal/platform/httpx"
)

// Handler serves the users endpoints.
type Handler struct {
	svc *Service
}

// NewHandler returns the users HTTP handler.
func NewHandler(svc *Service) *Handler { return &Handler{svc: svc} }

// GetMe returns the signed-in user.
func (h *Handler) GetMe(w http.ResponseWriter, r *http.Request) {
	p, ok := authn.FromContext(r.Context())
	if !ok {
		httpx.Error(w, http.StatusUnauthorized, "unauthorized", "Sign in to continue.")
		return
	}
	u, err := h.svc.Get(r.Context(), p.UserID)
	if errors.Is(err, ErrNotFound) {
		// The account was deleted after the token was issued.
		httpx.Error(w, http.StatusUnauthorized, "unauthorized", "Sign in to continue.")
		return
	}
	if err != nil {
		httpx.Error(w, http.StatusInternalServerError, "internal", "Something went wrong.")
		return
	}
	httpx.JSON(w, http.StatusOK, ToAPI(u))
}

// ToAPI converts a user to its API shape.
func ToAPI(u User) api.User {
	return api.User{
		Id:          u.ID,
		Email:       u.Email,
		DisplayName: u.DisplayName,
		Role:        api.UserRole(u.Role),
		Locale:      api.Locale(u.Locale),
		CreatedAt:   u.CreatedAt,
	}
}
