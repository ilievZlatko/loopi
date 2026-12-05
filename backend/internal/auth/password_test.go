package auth

import (
	"errors"
	"strings"
	"testing"
)

// testPasswordParams keep the tests fast. Production uses DefaultPasswordParams.
var testPasswordParams = PasswordParams{MemoryKiB: 64, Time: 1, Threads: 1}

func TestHashAndVerifyPassword(t *testing.T) {
	hash, err := hashPassword("correct horse", DefaultPasswordParams)
	if err != nil {
		t.Fatal(err)
	}
	if !strings.HasPrefix(hash, "$argon2id$v=19$m=19456,t=2,p=1$") {
		t.Errorf("hash = %q", hash)
	}
	if ok, err := verifyPassword("correct horse", hash); err != nil || !ok {
		t.Errorf("right password: %v, %v", ok, err)
	}
	if ok, err := verifyPassword("correct horse ", hash); err != nil || ok {
		t.Errorf("wrong password: %v, %v", ok, err)
	}

	again, _ := hashPassword("correct horse", DefaultPasswordParams)
	if again == hash {
		t.Error("two hashes of one password should differ (random salt)")
	}
}

func TestVerifyPasswordRejectsMalformedHashes(t *testing.T) {
	for _, h := range []string{"", "plain", "$argon2i$v=19$m=64,t=1,p=1$c2FsdA$aGFzaA", "$argon2id$v=19$m=x$c2FsdA$aGFzaA", "$argon2id$v=19$m=64,t=1,p=1$!!$aGFzaA"} {
		if _, err := verifyPassword("pw", h); !errors.Is(err, errBadHash) {
			t.Errorf("%q: err = %v", h, err)
		}
	}
}

func TestCheckPassword(t *testing.T) {
	for pw, ok := range map[string]bool{
		"short":                  false,
		"        ":               false,
		"eight ch":               true,
		"пароласм":               true, // 8 Cyrillic letters, 16 bytes
		strings.Repeat("a", 128): true,
		strings.Repeat("a", 129): false,
	} {
		if err := checkPassword(pw); (err == nil) != ok {
			t.Errorf("%q: err = %v, want ok=%v", pw, err, ok)
		}
	}
}
