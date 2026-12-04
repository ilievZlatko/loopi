package httpx

import (
	"encoding/json"
	"math"
	"net"
	"net/http"
	"strconv"
	"time"
)

type errorBody struct {
	Error errorDetail `json:"error"`
}

type errorDetail struct {
	Code    string `json:"code"`
	Message string `json:"message"`
}

// maxBodyBytes caps request bodies; no endpoint needs more.
const maxBodyBytes = 64 << 10

// JSON writes body as a JSON response.
func JSON(w http.ResponseWriter, status int, body any) {
	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	w.WriteHeader(status)
	// The status line is already sent, so an encoding error can't be reported.
	_ = json.NewEncoder(w).Encode(body)
}

// Error writes the standard API error shape.
func Error(w http.ResponseWriter, status int, code, message string) {
	JSON(w, status, errorBody{Error: errorDetail{Code: code, Message: message}})
}

// RateLimited writes a 429 with a Retry-After header in whole seconds.
func RateLimited(w http.ResponseWriter, retryAfter time.Duration, message string) {
	seconds := max(1, int(math.Ceil(retryAfter.Seconds())))
	w.Header().Set("Retry-After", strconv.Itoa(seconds))
	Error(w, http.StatusTooManyRequests, "rate_limited", message)
}

// DecodeJSON reads the request body into dst. On failure it writes a 400 and
// returns false.
func DecodeJSON(w http.ResponseWriter, r *http.Request, dst any) bool {
	r.Body = http.MaxBytesReader(w, r.Body, maxBodyBytes)
	if err := json.NewDecoder(r.Body).Decode(dst); err != nil {
		Error(w, http.StatusBadRequest, "invalid_request", "The request body is missing or malformed.")
		return false
	}
	return true
}

// ClientIP is the address of the connecting client. Proxy headers are
// ignored, because the API is not run behind a proxy.
func ClientIP(r *http.Request) string {
	host, _, err := net.SplitHostPort(r.RemoteAddr)
	if err != nil {
		return r.RemoteAddr
	}
	return host
}
