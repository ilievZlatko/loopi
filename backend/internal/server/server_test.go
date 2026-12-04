package server

import (
	"context"
	"encoding/json"
	"io"
	"log/slog"
	"net/http"
	"net/http/httptest"
	"regexp"
	"strings"
	"sync"
	"testing"
	"time"

	"loopi/backend/internal/auth"
	"loopi/backend/internal/platform/clock"
	"loopi/backend/internal/platform/mail"
	"loopi/backend/internal/users"
)

type inbox struct {
	mu   sync.Mutex
	sent []mail.Message
}

func (i *inbox) Send(_ context.Context, m mail.Message) error {
	i.mu.Lock()
	defer i.mu.Unlock()
	i.sent = append(i.sent, m)
	return nil
}

func (i *inbox) lastCode(t *testing.T) string {
	t.Helper()
	i.mu.Lock()
	defer i.mu.Unlock()
	if len(i.sent) == 0 {
		t.Fatal("no email sent")
	}
	return regexp.MustCompile(`\d{6}`).FindString(i.sent[len(i.sent)-1].Subject)
}

type testAPI struct {
	t       *testing.T
	handler http.Handler
	inbox   *inbox
	clock   *clock.Fake
}

func newTestAPI(t *testing.T) *testAPI {
	t.Helper()
	c := clock.NewFake(time.Date(2026, 12, 4, 9, 0, 0, 0, time.UTC))
	box := &inbox{}
	usersSvc := users.NewService(users.NewMemoryStore(), c)
	authSvc, err := auth.NewService(
		auth.DefaultConfig([]byte("server-test-secret-of-at-least-32-bytes")),
		auth.NewMemoryStore(), usersSvc, box, c, nil)
	if err != nil {
		t.Fatal(err)
	}
	logger := slog.New(slog.NewJSONHandler(io.Discard, nil))
	return &testAPI{
		t:       t,
		handler: New(logger, c, Modules{Auth: authSvc, Users: usersSvc}),
		inbox:   box,
		clock:   c,
	}
}

type response struct {
	status int
	header http.Header
	body   map[string]any
}

func (r response) errorCode() string {
	if e, ok := r.body["error"].(map[string]any); ok {
		code, _ := e["code"].(string)
		return code
	}
	return ""
}

func (a *testAPI) do(method, path, body string, headers ...string) response {
	a.t.Helper()
	req := httptest.NewRequest(method, path, strings.NewReader(body))
	req.RemoteAddr = "192.0.2.1:1234"
	for i := 0; i+1 < len(headers); i += 2 {
		req.Header.Set(headers[i], headers[i+1])
	}
	rec := httptest.NewRecorder()
	a.handler.ServeHTTP(rec, req)
	out := response{status: rec.Code, header: rec.Header()}
	if rec.Body.Len() > 0 {
		if err := json.Unmarshal(rec.Body.Bytes(), &out.body); err != nil {
			a.t.Fatalf("%s %s: body is not JSON: %q", method, path, rec.Body.String())
		}
	}
	return out
}

func TestSignInFlow(t *testing.T) {
	api := newTestAPI(t)

	r := api.do("GET", "/v1/auth/providers", "")
	if r.status != 200 || r.body["email"] != true || r.body["google"] != false || r.body["apple"] != false {
		t.Fatalf("providers: %d %v", r.status, r.body)
	}

	r = api.do("POST", "/v1/auth/otp/request", `{"email":"Rider@Example.com","locale":"bg"}`)
	if r.status != 202 || r.body["resend_after_seconds"] != 60.0 || r.body["expires_in_seconds"] != 600.0 {
		t.Fatalf("request: %d %v", r.status, r.body)
	}
	r = api.do("POST", "/v1/auth/otp/request", `{"email":"rider@example.com"}`)
	if r.status != 429 || r.errorCode() != "rate_limited" || r.header.Get("Retry-After") != "60" {
		t.Fatalf("second request: %d %v %v", r.status, r.body, r.header)
	}

	r = api.do("POST", "/v1/auth/otp/verify", `{"email":"rider@example.com","code":"12345"}`)
	if r.status != 400 || r.errorCode() != "invalid_request" {
		t.Fatalf("short code: %d %v", r.status, r.body)
	}

	code := api.inbox.lastCode(t)
	r = api.do("POST", "/v1/auth/otp/verify", `{"email":"rider@example.com","code":"`+code+`","locale":"bg"}`)
	if r.status != 200 || r.body["is_new_user"] != true {
		t.Fatalf("verify: %d %v", r.status, r.body)
	}
	user := r.body["user"].(map[string]any)
	if user["email"] != "rider@example.com" || user["role"] != "rider" || user["locale"] != "bg" {
		t.Errorf("user = %v", user)
	}
	access := r.body["access_token"].(string)
	refresh := r.body["refresh_token"].(string)

	r = api.do("GET", "/v1/me", "", "Authorization", "Bearer "+access)
	if r.status != 200 || r.body["email"] != "rider@example.com" {
		t.Fatalf("me: %d %v", r.status, r.body)
	}

	r = api.do("POST", "/v1/auth/refresh", `{"refresh_token":"`+refresh+`"}`)
	if r.status != 200 || r.body["refresh_token"] == refresh {
		t.Fatalf("refresh: %d %v", r.status, r.body)
	}
	next := r.body["refresh_token"].(string)

	r = api.do("POST", "/v1/auth/refresh", `{"refresh_token":"`+refresh+`"}`)
	if r.status != 401 || r.errorCode() != "token_invalid" {
		t.Fatalf("reused refresh token: %d %v", r.status, r.body)
	}

	r = api.do("POST", "/v1/auth/logout", `{"refresh_token":"`+next+`"}`)
	if r.status != 204 {
		t.Fatalf("logout: %d", r.status)
	}
}

func TestErrors(t *testing.T) {
	api := newTestAPI(t)

	tests := []struct {
		name       string
		method     string
		path       string
		body       string
		headers    []string
		wantStatus int
		wantCode   string
	}{
		{"me without a token", "GET", "/v1/me", "", nil, 401, "unauthorized"},
		{"me with a bad token", "GET", "/v1/me", "", []string{"Authorization", "Bearer nope"}, 401, "unauthorized"},
		{"not a bearer token", "GET", "/v1/me", "", []string{"Authorization", "Basic abc"}, 401, "unauthorized"},
		{"malformed body", "POST", "/v1/auth/otp/request", `{"email":`, nil, 400, "invalid_request"},
		{"invalid email", "POST", "/v1/auth/otp/request", `{"email":"nope"}`, nil, 400, "invalid_request"},
		{"no code requested", "POST", "/v1/auth/otp/verify", `{"email":"a@example.com","code":"123456"}`, nil, 401, "code_expired"},
		{"provider off", "POST", "/v1/auth/oauth/google", `{"id_token":"x"}`, nil, 404, "provider_disabled"},
		{"unknown provider", "POST", "/v1/auth/oauth/facebook", `{"id_token":"x"}`, nil, 404, "provider_disabled"},
		{"missing id token", "POST", "/v1/auth/oauth/apple", `{}`, nil, 400, "invalid_request"},
		{"unknown refresh token", "POST", "/v1/auth/refresh", `{"refresh_token":"nope"}`, nil, 401, "token_invalid"},
		{"unknown logout token", "POST", "/v1/auth/logout", `{"refresh_token":"nope"}`, nil, 204, ""},
	}
	for _, tc := range tests {
		t.Run(tc.name, func(t *testing.T) {
			r := api.do(tc.method, tc.path, tc.body, tc.headers...)
			if r.status != tc.wantStatus || r.errorCode() != tc.wantCode {
				t.Fatalf("got %d %q, want %d %q (%v)", r.status, r.errorCode(), tc.wantStatus, tc.wantCode, r.body)
			}
		})
	}
}

func TestCodeRequestsAreLimitedPerIP(t *testing.T) {
	api := newTestAPI(t)
	for i := range 10 {
		email := strings.Repeat("a", i+1) + "@example.com"
		if r := api.do("POST", "/v1/auth/otp/request", `{"email":"`+email+`"}`); r.status != 202 {
			t.Fatalf("request %d: %d %v", i+1, r.status, r.body)
		}
	}
	r := api.do("POST", "/v1/auth/otp/request", `{"email":"new@example.com"}`)
	if r.status != 429 || r.header.Get("Retry-After") == "" {
		t.Fatalf("11th request: %d %v", r.status, r.body)
	}
	api.clock.Advance(time.Minute)
	if r := api.do("POST", "/v1/auth/otp/request", `{"email":"new@example.com"}`); r.status != 202 {
		t.Fatalf("after a minute: %d %v", r.status, r.body)
	}
}
