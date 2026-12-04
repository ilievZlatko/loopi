package auth

import (
	"context"
	"crypto/rand"
	"crypto/rsa"
	"crypto/sha256"
	"encoding/hex"
	"errors"
	"testing"
	"time"

	"github.com/golang-jwt/jwt/v5"

	"loopi/backend/internal/platform/clock"
)

func TestProviderTokens(t *testing.T) {
	providerKey, err := rsa.GenerateKey(rand.Reader, 2048)
	if err != nil {
		t.Fatal(err)
	}
	otherKey, err := rsa.GenerateKey(rand.Reader, 2048)
	if err != nil {
		t.Fatal(err)
	}
	now := time.Date(2026, 12, 4, 9, 0, 0, 0, time.UTC)
	c := clock.NewFake(now)
	keys := func(*jwt.Token) (any, error) { return &providerKey.PublicKey, nil }
	google := newGoogleVerifier(keys, []string{"ios-client", "web-client"}, c)
	apple := newAppleVerifier(keys, []string{"dev.loopi.loopi"}, c)

	rawNonce := "raw-nonce-from-the-app"
	sum := sha256.Sum256([]byte(rawNonce))
	hashedNonce := hex.EncodeToString(sum[:])

	type claims = jwt.MapClaims
	googleClaims := func(change func(claims)) claims {
		c := claims{
			"iss":            "https://accounts.google.com",
			"aud":            "web-client",
			"sub":            "google-123",
			"email":          "ana@example.com",
			"email_verified": true,
			"name":           "Ana",
			"iat":            now.Add(-time.Minute).Unix(),
			"exp":            now.Add(time.Hour).Unix(),
		}
		if change != nil {
			change(c)
		}
		return c
	}
	appleClaims := func(change func(claims)) claims {
		c := claims{
			"iss":            "https://appleid.apple.com",
			"aud":            "dev.loopi.loopi",
			"sub":            "apple-456",
			"email":          "x@privaterelay.appleid.com",
			"email_verified": "true", // Apple has sent strings
			"nonce":          hashedNonce,
			"iat":            now.Add(-time.Minute).Unix(),
			"exp":            now.Add(time.Hour).Unix(),
		}
		if change != nil {
			change(c)
		}
		return c
	}
	sign := func(c claims, key *rsa.PrivateKey) string {
		token, err := jwt.NewWithClaims(jwt.SigningMethodRS256, c).SignedString(key)
		if err != nil {
			t.Fatal(err)
		}
		return token
	}

	tests := []struct {
		name     string
		verifier *jwtVerifier
		token    string
		nonce    string
		want     ProviderIdentity
		wantErr  bool
	}{
		{
			name:     "valid Google token",
			verifier: google,
			token:    sign(googleClaims(nil), providerKey),
			want:     ProviderIdentity{Subject: "google-123", Email: "ana@example.com", EmailVerified: true, Name: "Ana"},
		},
		{
			name:     "Google issuer without https",
			verifier: google,
			token:    sign(googleClaims(func(c claims) { c["iss"] = "accounts.google.com" }), providerKey),
			want:     ProviderIdentity{Subject: "google-123", Email: "ana@example.com", EmailVerified: true, Name: "Ana"},
		},
		{
			name:     "Google token with a matching nonce",
			verifier: google,
			token:    sign(googleClaims(func(c claims) { c["nonce"] = "n1" }), providerKey),
			nonce:    "n1",
			want:     ProviderIdentity{Subject: "google-123", Email: "ana@example.com", EmailVerified: true, Name: "Ana"},
		},
		{
			name:     "valid Apple token, email_verified as a string",
			verifier: apple,
			token:    sign(appleClaims(nil), providerKey),
			nonce:    rawNonce,
			want:     ProviderIdentity{Subject: "apple-456", Email: "x@privaterelay.appleid.com", EmailVerified: true},
		},
		{name: "issued to another app", verifier: google, wantErr: true,
			token: sign(googleClaims(func(c claims) { c["aud"] = "someone-else" }), providerKey)},
		{name: "from another issuer", verifier: google, wantErr: true,
			token: sign(googleClaims(func(c claims) { c["iss"] = "https://evil.example" }), providerKey)},
		{name: "expired", verifier: google, wantErr: true,
			token: sign(googleClaims(func(c claims) { c["exp"] = now.Add(-time.Minute).Unix() }), providerKey)},
		{name: "issued in the future", verifier: google, wantErr: true,
			token: sign(googleClaims(func(c claims) { c["iat"] = now.Add(time.Hour).Unix() }), providerKey)},
		{name: "signed by someone else", verifier: google, wantErr: true,
			token: sign(googleClaims(nil), otherKey)},
		{name: "no subject", verifier: google, wantErr: true,
			token: sign(googleClaims(func(c claims) { delete(c, "sub") }), providerKey)},
		{name: "Google nonce mismatch", verifier: google, nonce: "n2", wantErr: true,
			token: sign(googleClaims(func(c claims) { c["nonce"] = "n1" }), providerKey)},
		{name: "Apple without a nonce", verifier: apple, wantErr: true,
			token: sign(appleClaims(nil), providerKey)},
		{name: "Apple with the wrong nonce", verifier: apple, nonce: "another", wantErr: true,
			token: sign(appleClaims(nil), providerKey)},
		{name: "Apple given the hash instead of the raw nonce", verifier: apple, nonce: hashedNonce, wantErr: true,
			token: sign(appleClaims(nil), providerKey)},
		{name: "unsigned token", verifier: google, wantErr: true,
			token: func() string {
				s, _ := jwt.NewWithClaims(jwt.SigningMethodNone, googleClaims(nil)).SignedString(jwt.UnsafeAllowNoneSignatureType)
				return s
			}()},
		{name: "not a token", verifier: google, token: "nope", wantErr: true},
	}

	for _, tc := range tests {
		t.Run(tc.name, func(t *testing.T) {
			got, err := tc.verifier.Verify(context.Background(), tc.token, tc.nonce)
			if tc.wantErr {
				if !errors.Is(err, ErrTokenInvalid) {
					t.Fatalf("err = %v, want ErrTokenInvalid", err)
				}
				return
			}
			if err != nil {
				t.Fatal(err)
			}
			if got != tc.want {
				t.Fatalf("got %+v, want %+v", got, tc.want)
			}
		})
	}
}
