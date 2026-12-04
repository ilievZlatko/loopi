package httpx

import (
	"io"
	"log/slog"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"

	"loopi/backend/internal/api"
)

// testServer answers health and leaves every other endpoint unimplemented.
type testServer struct {
	api.Unimplemented
}

func (testServer) GetHealth(w http.ResponseWriter, r *http.Request) { System{}.GetHealth(w, r) }

func TestRouter(t *testing.T) {
	router := NewRouter(slog.New(slog.NewJSONHandler(io.Discard, nil)), testServer{})

	tests := []struct {
		name       string
		method     string
		path       string
		wantStatus int
		wantBody   string
	}{
		{"health", http.MethodGet, "/v1/health", http.StatusOK, `{"status":"ok"}`},
		{"unknown path", http.MethodGet, "/v1/nope", http.StatusNotFound, `"code":"not_found"`},
		{"wrong method", http.MethodPost, "/v1/health", http.StatusMethodNotAllowed, `"code":"method_not_allowed"`},
	}

	for _, tc := range tests {
		t.Run(tc.name, func(t *testing.T) {
			rec := httptest.NewRecorder()
			router.ServeHTTP(rec, httptest.NewRequest(tc.method, tc.path, nil))

			if rec.Code != tc.wantStatus {
				t.Errorf("status = %d, want %d", rec.Code, tc.wantStatus)
			}
			if body := rec.Body.String(); !strings.Contains(body, tc.wantBody) {
				t.Errorf("body = %q, want it to contain %q", body, tc.wantBody)
			}
		})
	}
}
