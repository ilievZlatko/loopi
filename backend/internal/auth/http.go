package auth

import (
	"errors"
	"log/slog"
	"net/http"
	"strings"
	"time"

	"loopi/backend/internal/api"
	"loopi/backend/internal/platform/authn"
	"loopi/backend/internal/platform/clock"
	"loopi/backend/internal/platform/httpx"
	"loopi/backend/internal/platform/ratelimit"
	"loopi/backend/internal/users"
)

// Per-IP limits on the password endpoints, on top of the per-account lock.
const (
	ipRegistersPerWindow = 10
	ipLoginsPerWindow    = 30
	ipWindow             = time.Minute
)

// Handler serves the auth endpoints.
type Handler struct {
	svc        *Service
	logger     *slog.Logger
	registerIP *ratelimit.Limiter
	loginIP    *ratelimit.Limiter
}

// NewHandler returns the auth HTTP handler.
func NewHandler(svc *Service, logger *slog.Logger, c clock.Clock) *Handler {
	return &Handler{
		svc:        svc,
		logger:     logger,
		registerIP: ratelimit.New(ipRegistersPerWindow, ipWindow, c),
		loginIP:    ratelimit.New(ipLoginsPerWindow, ipWindow, c),
	}
}

// GetAuthProviders lists the sign-in methods that are on.
func (h *Handler) GetAuthProviders(w http.ResponseWriter, _ *http.Request) {
	httpx.JSON(w, http.StatusOK, api.AuthProviders{
		Email:  true,
		Google: h.svc.ProviderEnabled(ProviderGoogle),
		Apple:  h.svc.ProviderEnabled(ProviderApple),
	})
}

// Register creates an account with an email and a password.
func (h *Handler) Register(w http.ResponseWriter, r *http.Request) {
	if ok, wait := h.registerIP.Allow(httpx.ClientIP(r)); !ok {
		httpx.RateLimited(w, wait, "Too many requests. Try again shortly.")
		return
	}
	var body api.RegisterRequest
	if !httpx.DecodeJSON(w, r, &body) {
		return
	}
	session, err := h.svc.Register(r.Context(), string(body.Email), body.Password, trimmedName(body.DisplayName), localeOf(body.Locale))
	if err != nil {
		h.writeError(w, r, err)
		return
	}
	httpx.JSON(w, http.StatusCreated, toAPISession(session))
}

// Login signs in with an email and a password.
func (h *Handler) Login(w http.ResponseWriter, r *http.Request) {
	if ok, wait := h.loginIP.Allow(httpx.ClientIP(r)); !ok {
		httpx.RateLimited(w, wait, "Too many requests. Try again shortly.")
		return
	}
	var body api.LoginRequest
	if !httpx.DecodeJSON(w, r, &body) {
		return
	}
	session, err := h.svc.Login(r.Context(), string(body.Email), body.Password)
	if err != nil {
		h.writeError(w, r, err)
		return
	}
	httpx.JSON(w, http.StatusOK, toAPISession(session))
}

// SignInWithProvider signs in with a Google or Apple ID token.
func (h *Handler) SignInWithProvider(w http.ResponseWriter, r *http.Request, provider api.OAuthProvider) {
	if provider != api.Google && provider != api.Apple {
		httpx.Error(w, http.StatusNotFound, "provider_disabled", "This sign-in method is not available.")
		return
	}
	var body api.ProviderSignIn
	if !httpx.DecodeJSON(w, r, &body) {
		return
	}
	if strings.TrimSpace(body.IdToken) == "" {
		httpx.Error(w, http.StatusBadRequest, "invalid_request", "id_token is required.")
		return
	}
	nonce := ""
	if body.Nonce != nil {
		nonce = *body.Nonce
	}
	session, err := h.svc.SignInWithProvider(r.Context(), string(provider), body.IdToken, nonce, trimmedName(body.DisplayName), localeOf(body.Locale))
	if err != nil {
		h.writeError(w, r, err)
		return
	}
	httpx.JSON(w, http.StatusOK, toAPISession(session))
}

// RefreshSession swaps a refresh token for a new session.
func (h *Handler) RefreshSession(w http.ResponseWriter, r *http.Request) {
	var body api.RefreshTokenBody
	if !httpx.DecodeJSON(w, r, &body) {
		return
	}
	session, err := h.svc.Refresh(r.Context(), body.RefreshToken)
	if err != nil {
		h.writeError(w, r, err)
		return
	}
	httpx.JSON(w, http.StatusOK, toAPISession(session))
}

// Logout ends a session.
func (h *Handler) Logout(w http.ResponseWriter, r *http.Request) {
	var body api.RefreshTokenBody
	if !httpx.DecodeJSON(w, r, &body) {
		return
	}
	if err := h.svc.Logout(r.Context(), body.RefreshToken); err != nil {
		h.writeError(w, r, err)
		return
	}
	w.WriteHeader(http.StatusNoContent)
}

// Middleware reads a bearer token, when there is one, and puts its user in
// the request context. Endpoints that need a user check authn.FromContext.
func (s *Service) Middleware(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		header := r.Header.Get("Authorization")
		if header == "" {
			next.ServeHTTP(w, r)
			return
		}
		token, ok := strings.CutPrefix(header, "Bearer ")
		if !ok {
			httpx.Error(w, http.StatusUnauthorized, "unauthorized", "Use a Bearer token.")
			return
		}
		p, err := s.ParseAccessToken(token)
		if err != nil {
			httpx.Error(w, http.StatusUnauthorized, "unauthorized", "The access token is invalid or expired.")
			return
		}
		next.ServeHTTP(w, r.WithContext(authn.WithPrincipal(r.Context(), p)))
	})
}

func (h *Handler) writeError(w http.ResponseWriter, r *http.Request, err error) {
	var limited *RateLimitError
	switch {
	case errors.As(err, &limited):
		httpx.RateLimited(w, limited.RetryAfter, "Too many wrong passwords. Try again later.")
	case errors.Is(err, ErrInvalidEmail):
		httpx.Error(w, http.StatusBadRequest, "invalid_request", "Enter a valid email address.")
	case errors.Is(err, ErrWeakPassword):
		httpx.Error(w, http.StatusBadRequest, "weak_password", "Use at least 8 characters.")
	case errors.Is(err, ErrEmailTaken):
		httpx.Error(w, http.StatusConflict, "email_taken", "This email already has an account. Sign in instead.")
	case errors.Is(err, ErrInvalidCredentials):
		httpx.Error(w, http.StatusUnauthorized, "invalid_credentials", "The email or password is wrong.")
	case errors.Is(err, ErrProviderDisabled):
		httpx.Error(w, http.StatusNotFound, "provider_disabled", "This sign-in method is not available.")
	case errors.Is(err, ErrTokenInvalid):
		httpx.Error(w, http.StatusUnauthorized, "token_invalid", "Sign in again.")
	default:
		// Never log the request body: it holds passwords and tokens.
		h.logger.Error("auth request failed", "path", r.URL.Path, "error", err)
		httpx.Error(w, http.StatusInternalServerError, "internal", "Something went wrong.")
	}
}

func toAPISession(s Session) api.Session {
	return api.Session{
		AccessToken:           s.AccessToken,
		AccessTokenExpiresAt:  s.AccessExpiresAt,
		RefreshToken:          s.RefreshToken,
		RefreshTokenExpiresAt: s.RefreshExpiresAt,
		User:                  users.ToAPI(s.User),
		IsNewUser:             s.IsNewUser,
	}
}

func localeOf(l *api.Locale) string {
	if l == nil {
		return ""
	}
	return string(*l)
}

func trimmedName(name *string) *string {
	if name == nil {
		return nil
	}
	n := strings.TrimSpace(*name)
	if n == "" {
		return nil
	}
	if r := []rune(n); len(r) > 100 {
		n = string(r[:100])
	}
	return &n
}
