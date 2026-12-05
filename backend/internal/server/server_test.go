package server

import (
	"encoding/json"
	"io"
	"log/slog"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
	"time"

	"loopi/backend/internal/auth"
	"loopi/backend/internal/platform/clock"
	"loopi/backend/internal/users"
)

type testAPI struct {
	t       *testing.T
	handler http.Handler
	clock   *clock.Fake
}

func newTestAPI(t *testing.T) *testAPI {
	t.Helper()
	c := clock.NewFake(time.Date(2026, 12, 4, 9, 0, 0, 0, time.UTC))
	usersSvc := users.NewService(users.NewMemoryStore(), c)
	cfg := auth.DefaultConfig([]byte("server-test-secret-of-at-least-32-bytes"))
	cfg.Password = auth.PasswordParams{MemoryKiB: 64, Time: 1, Threads: 1} // fast for tests
	authSvc, err := auth.NewService(cfg, auth.NewMemoryStore(), usersSvc, c, nil)
	if err != nil {
		t.Fatal(err)
	}
	logger := slog.New(slog.NewJSONHandler(io.Discard, nil))
	return &testAPI{
		t:       t,
		handler: New(logger, c, Modules{Auth: authSvc, Users: usersSvc}),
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

	r = api.do("POST", "/v1/auth/register", `{"email":"Rider@Example.com","password":"short","locale":"bg"}`)
	if r.status != 400 || r.errorCode() != "weak_password" {
		t.Fatalf("weak password: %d %v", r.status, r.body)
	}
	r = api.do("POST", "/v1/auth/register", `{"email":"Rider@Example.com","password":"correct horse","display_name":" Ana ","locale":"bg"}`)
	if r.status != 201 || r.body["is_new_user"] != true {
		t.Fatalf("register: %d %v", r.status, r.body)
	}
	if name := r.body["user"].(map[string]any)["display_name"]; name != "Ana" {
		t.Errorf("display name = %v", name)
	}
	r = api.do("POST", "/v1/auth/register", `{"email":"rider@example.com","password":"another one"}`)
	if r.status != 409 || r.errorCode() != "email_taken" {
		t.Fatalf("second register: %d %v", r.status, r.body)
	}

	r = api.do("POST", "/v1/auth/login", `{"email":"rider@example.com","password":"wrong horse"}`)
	if r.status != 401 || r.errorCode() != "invalid_credentials" {
		t.Fatalf("wrong password: %d %v", r.status, r.body)
	}
	r = api.do("POST", "/v1/auth/login", `{"email":"rider@example.com","password":"correct horse"}`)
	if r.status != 200 || r.body["is_new_user"] != false {
		t.Fatalf("login: %d %v", r.status, r.body)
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
		{"malformed body", "POST", "/v1/auth/login", `{"email":`, nil, 400, "invalid_request"},
		{"invalid email", "POST", "/v1/auth/register", `{"email":"nope","password":"correct horse"}`, nil, 400, "invalid_request"},
		{"unknown email", "POST", "/v1/auth/login", `{"email":"a@example.com","password":"correct horse"}`, nil, 401, "invalid_credentials"},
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

func TestLoginsAreLimitedPerIP(t *testing.T) {
	api := newTestAPI(t)
	for i := range 30 {
		if r := api.do("POST", "/v1/auth/login", `{"email":"a@example.com","password":"wrong horse"}`); r.status != 401 {
			t.Fatalf("login %d: %d %v", i+1, r.status, r.body)
		}
	}
	r := api.do("POST", "/v1/auth/login", `{"email":"a@example.com","password":"wrong horse"}`)
	if r.status != 429 || r.header.Get("Retry-After") == "" {
		t.Fatalf("31st login: %d %v", r.status, r.body)
	}
	api.clock.Advance(time.Minute)
	if r := api.do("POST", "/v1/auth/login", `{"email":"a@example.com","password":"wrong horse"}`); r.status != 401 {
		t.Fatalf("after a minute: %d %v", r.status, r.body)
	}
}
