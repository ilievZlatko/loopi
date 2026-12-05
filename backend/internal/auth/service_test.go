package auth

import (
	"context"
	"errors"
	"strings"
	"testing"
	"time"

	"loopi/backend/internal/platform/clock"
	"loopi/backend/internal/users"
)

var testSecret = []byte("test-secret-that-is-at-least-32-bytes-long")

const testPassword = "correct horse"

// fakeVerifier accepts any token and returns the identity it is given.
type fakeVerifier struct {
	identity ProviderIdentity
	err      error
}

func (f *fakeVerifier) Verify(context.Context, string, string) (ProviderIdentity, error) {
	return f.identity, f.err
}

type fixture struct {
	svc    *Service
	store  *MemoryStore
	users  *users.Service
	clock  *clock.Fake
	google *fakeVerifier
}

func newFixture(t *testing.T) *fixture {
	t.Helper()
	c := clock.NewFake(time.Date(2026, 12, 4, 9, 0, 0, 0, time.UTC))
	f := &fixture{
		store:  NewMemoryStore(),
		users:  users.NewService(users.NewMemoryStore(), c),
		clock:  c,
		google: &fakeVerifier{},
	}
	cfg := DefaultConfig(testSecret)
	cfg.Password = testPasswordParams
	svc, err := NewService(cfg, f.store, f.users, c, map[string]IDTokenVerifier{ProviderGoogle: f.google})
	if err != nil {
		t.Fatal(err)
	}
	f.svc = svc
	return f
}

// signIn creates an account for email with testPassword.
func (f *fixture) signIn(t *testing.T, email string) Session {
	t.Helper()
	s, err := f.svc.Register(context.Background(), email, testPassword, nil, "en")
	if err != nil {
		t.Fatalf("Register: %v", err)
	}
	return s
}

func TestRegister(t *testing.T) {
	ctx := context.Background()

	t.Run("creates the account and signs it in", func(t *testing.T) {
		f := newFixture(t)
		name := "Ana"
		s, err := f.svc.Register(ctx, "  Ana@Example.COM ", testPassword, &name, "bg")
		if err != nil {
			t.Fatal(err)
		}
		u := s.User
		if !s.IsNewUser || u.Email == nil || *u.Email != "ana@example.com" || *u.DisplayName != "Ana" || u.Locale != "bg" {
			t.Errorf("session %+v, user %+v", s, u)
		}
		if s.AccessToken == "" || s.RefreshToken == "" {
			t.Error("no tokens")
		}
	})

	t.Run("an email gets one account", func(t *testing.T) {
		f := newFixture(t)
		f.signIn(t, "ana@example.com")
		if _, err := f.svc.Register(ctx, "ANA@example.com", "another password", nil, "en"); !errors.Is(err, ErrEmailTaken) {
			t.Errorf("err = %v, want ErrEmailTaken", err)
		}
	})

	t.Run("an email already used with Google can't register again", func(t *testing.T) {
		f := newFixture(t)
		f.google.identity = ProviderIdentity{Subject: "g-1", Email: "ana@example.com", EmailVerified: true}
		if _, err := f.svc.SignInWithProvider(ctx, ProviderGoogle, "token", "", nil, "en"); err != nil {
			t.Fatal(err)
		}
		if _, err := f.svc.Register(ctx, "ana@example.com", testPassword, nil, "en"); !errors.Is(err, ErrEmailTaken) {
			t.Errorf("err = %v, want ErrEmailTaken", err)
		}
	})

	t.Run("checks the email and the password rules", func(t *testing.T) {
		f := newFixture(t)
		if _, err := f.svc.Register(ctx, "not-an-email", testPassword, nil, "en"); !errors.Is(err, ErrInvalidEmail) {
			t.Errorf("bad email: err = %v", err)
		}
		if _, err := f.svc.Register(ctx, "ana@example.com", "short", nil, "en"); !errors.Is(err, ErrWeakPassword) {
			t.Errorf("short password: err = %v", err)
		}
	})

	t.Run("stores only an argon2id hash", func(t *testing.T) {
		f := newFixture(t)
		s := f.signIn(t, "ana@example.com")
		cred, err := f.store.FindPassword(ctx, s.User.ID)
		if err != nil {
			t.Fatal(err)
		}
		if !strings.HasPrefix(cred.Hash, "$argon2id$") || strings.Contains(cred.Hash, testPassword) {
			t.Errorf("stored %q", cred.Hash)
		}
	})
}

func TestLogin(t *testing.T) {
	ctx := context.Background()

	t.Run("the right password signs in to the same account", func(t *testing.T) {
		f := newFixture(t)
		created := f.signIn(t, "ana@example.com")
		s, err := f.svc.Login(ctx, " ANA@example.com", testPassword)
		if err != nil {
			t.Fatal(err)
		}
		if s.User.ID != created.User.ID || s.IsNewUser {
			t.Errorf("got %+v", s)
		}
	})

	t.Run("a wrong password and an unknown email fail the same way", func(t *testing.T) {
		f := newFixture(t)
		f.signIn(t, "ana@example.com")
		if _, err := f.svc.Login(ctx, "ana@example.com", "wrong password"); !errors.Is(err, ErrInvalidCredentials) {
			t.Errorf("wrong password: err = %v", err)
		}
		if _, err := f.svc.Login(ctx, "bob@example.com", testPassword); !errors.Is(err, ErrInvalidCredentials) {
			t.Errorf("unknown email: err = %v", err)
		}
	})

	t.Run("a Google account has no password", func(t *testing.T) {
		f := newFixture(t)
		f.google.identity = ProviderIdentity{Subject: "g-1", Email: "ana@example.com", EmailVerified: true}
		if _, err := f.svc.SignInWithProvider(ctx, ProviderGoogle, "token", "", nil, "en"); err != nil {
			t.Fatal(err)
		}
		if _, err := f.svc.Login(ctx, "ana@example.com", testPassword); !errors.Is(err, ErrInvalidCredentials) {
			t.Errorf("err = %v", err)
		}
	})

	t.Run("10 wrong passwords lock the account for 15 minutes", func(t *testing.T) {
		f := newFixture(t)
		f.signIn(t, "ana@example.com")
		for i := 0; i < 10; i++ {
			if _, err := f.svc.Login(ctx, "ana@example.com", "wrong password"); !errors.Is(err, ErrInvalidCredentials) {
				t.Fatalf("try %d: err = %v", i+1, err)
			}
		}
		var limited *RateLimitError
		if _, err := f.svc.Login(ctx, "ana@example.com", testPassword); !errors.As(err, &limited) || limited.RetryAfter != 15*time.Minute {
			t.Fatalf("while locked: err = %v", err)
		}
		f.clock.Advance(15 * time.Minute)
		if _, err := f.svc.Login(ctx, "ana@example.com", testPassword); err != nil {
			t.Fatalf("after the lock: %v", err)
		}
	})

	t.Run("a right password clears the count of wrong ones", func(t *testing.T) {
		f := newFixture(t)
		s := f.signIn(t, "ana@example.com")
		for i := 0; i < 9; i++ {
			_, _ = f.svc.Login(ctx, "ana@example.com", "wrong password")
		}
		if _, err := f.svc.Login(ctx, "ana@example.com", testPassword); err != nil {
			t.Fatal(err)
		}
		if cred, _ := f.store.FindPassword(ctx, s.User.ID); cred.FailedAttempts != 0 {
			t.Errorf("failures = %d", cred.FailedAttempts)
		}
		if _, err := f.svc.Login(ctx, "ana@example.com", "wrong password"); !errors.Is(err, ErrInvalidCredentials) {
			t.Errorf("one wrong try after: err = %v", err)
		}
	})
}

func TestAccessToken(t *testing.T) {
	f := newFixture(t)
	s := f.signIn(t, "a@example.com")

	p, err := f.svc.ParseAccessToken(s.AccessToken)
	if err != nil || p.UserID != s.User.ID || p.Role != users.RoleRider {
		t.Fatalf("parse: %+v, %v", p, err)
	}
	if !s.AccessExpiresAt.Equal(f.clock.Now().Add(15 * time.Minute)) {
		t.Errorf("expires at %v", s.AccessExpiresAt)
	}

	other, err := NewService(DefaultConfig([]byte("another-secret-that-is-32-bytes-long!!")), f.store, f.users, f.clock, nil)
	if err != nil {
		t.Fatal(err)
	}
	if _, err := other.ParseAccessToken(s.AccessToken); !errors.Is(err, ErrTokenInvalid) {
		t.Errorf("token from another secret: err = %v", err)
	}
	if _, err := f.svc.ParseAccessToken(s.AccessToken + "x"); !errors.Is(err, ErrTokenInvalid) {
		t.Errorf("tampered token: err = %v", err)
	}

	f.clock.Advance(15 * time.Minute)
	if _, err := f.svc.ParseAccessToken(s.AccessToken); !errors.Is(err, ErrTokenInvalid) {
		t.Errorf("expired token: err = %v", err)
	}
}

func TestRefresh(t *testing.T) {
	ctx := context.Background()

	t.Run("rotates the refresh token", func(t *testing.T) {
		f := newFixture(t)
		s := f.signIn(t, "a@example.com")
		next, err := f.svc.Refresh(ctx, s.RefreshToken)
		if err != nil {
			t.Fatal(err)
		}
		if next.RefreshToken == s.RefreshToken || next.User.ID != s.User.ID || next.IsNewUser {
			t.Fatalf("got %+v", next)
		}
	})

	t.Run("reusing a token ends the whole session", func(t *testing.T) {
		f := newFixture(t)
		s := f.signIn(t, "a@example.com")
		next, err := f.svc.Refresh(ctx, s.RefreshToken)
		if err != nil {
			t.Fatal(err)
		}
		if _, err := f.svc.Refresh(ctx, s.RefreshToken); !errors.Is(err, ErrTokenInvalid) {
			t.Fatalf("reuse: err = %v", err)
		}
		if _, err := f.svc.Refresh(ctx, next.RefreshToken); !errors.Is(err, ErrTokenInvalid) {
			t.Fatalf("newer token after reuse: err = %v", err)
		}
	})

	t.Run("other sessions are untouched by reuse", func(t *testing.T) {
		f := newFixture(t)
		phone := f.signIn(t, "a@example.com")
		f.clock.Advance(time.Minute)
		tablet, err := f.svc.Login(ctx, "a@example.com", testPassword)
		if err != nil {
			t.Fatal(err)
		}
		if _, err := f.svc.Refresh(ctx, phone.RefreshToken); err != nil {
			t.Fatal(err)
		}
		_, _ = f.svc.Refresh(ctx, phone.RefreshToken) // reuse on the phone
		if _, err := f.svc.Refresh(ctx, tablet.RefreshToken); err != nil {
			t.Fatalf("tablet: %v", err)
		}
	})

	t.Run("expires after 30 days", func(t *testing.T) {
		f := newFixture(t)
		s := f.signIn(t, "a@example.com")
		f.clock.Advance(30 * 24 * time.Hour)
		if _, err := f.svc.Refresh(ctx, s.RefreshToken); !errors.Is(err, ErrTokenInvalid) {
			t.Fatalf("err = %v", err)
		}
	})

	t.Run("unknown token", func(t *testing.T) {
		f := newFixture(t)
		if _, err := f.svc.Refresh(ctx, "nope"); !errors.Is(err, ErrTokenInvalid) {
			t.Fatalf("err = %v", err)
		}
	})

	t.Run("logout ends the session and ignores unknown tokens", func(t *testing.T) {
		f := newFixture(t)
		s := f.signIn(t, "a@example.com")
		if err := f.svc.Logout(ctx, s.RefreshToken); err != nil {
			t.Fatal(err)
		}
		if _, err := f.svc.Refresh(ctx, s.RefreshToken); !errors.Is(err, ErrTokenInvalid) {
			t.Fatalf("after logout: err = %v", err)
		}
		if err := f.svc.Logout(ctx, "nope"); err != nil {
			t.Fatalf("unknown token: %v", err)
		}
	})
}

func TestSignInWithProvider(t *testing.T) {
	ctx := context.Background()
	name := "Ana"

	t.Run("off when not configured", func(t *testing.T) {
		f := newFixture(t)
		if _, err := f.svc.SignInWithProvider(ctx, ProviderApple, "t", "n", nil, "en"); !errors.Is(err, ErrProviderDisabled) {
			t.Fatalf("err = %v", err)
		}
	})

	t.Run("a verified email joins the existing account", func(t *testing.T) {
		f := newFixture(t)
		byEmail := f.signIn(t, "ana@example.com")
		f.google.identity = ProviderIdentity{Subject: "g-1", Email: "Ana@Example.com", EmailVerified: true}

		s, err := f.svc.SignInWithProvider(ctx, ProviderGoogle, "t", "", &name, "en")
		if err != nil {
			t.Fatal(err)
		}
		if s.User.ID != byEmail.User.ID || s.IsNewUser {
			t.Fatalf("got user %v (new: %v), want %v", s.User.ID, s.IsNewUser, byEmail.User.ID)
		}
	})

	t.Run("an unverified email gets its own account", func(t *testing.T) {
		f := newFixture(t)
		byEmail := f.signIn(t, "ana@example.com")
		f.google.identity = ProviderIdentity{Subject: "g-2", Email: "ana@example.com", EmailVerified: false}

		s, err := f.svc.SignInWithProvider(ctx, ProviderGoogle, "t", "", &name, "en")
		if err != nil {
			t.Fatal(err)
		}
		if s.User.ID == byEmail.User.ID || !s.IsNewUser || s.User.Email != nil {
			t.Fatalf("took over the email account: %+v", s.User)
		}
		if s.User.DisplayName == nil || *s.User.DisplayName != "Ana" {
			t.Errorf("name = %v", s.User.DisplayName)
		}
	})

	t.Run("the same provider account signs in to the same user", func(t *testing.T) {
		f := newFixture(t)
		f.google.identity = ProviderIdentity{Subject: "g-3", Name: "Ana B"}
		first, err := f.svc.SignInWithProvider(ctx, ProviderGoogle, "t", "", nil, "bg")
		if err != nil {
			t.Fatal(err)
		}
		second, err := f.svc.SignInWithProvider(ctx, ProviderGoogle, "t", "", nil, "en")
		if err != nil {
			t.Fatal(err)
		}
		if second.User.ID != first.User.ID || second.IsNewUser {
			t.Fatal("second sign-in made a new account")
		}
		if first.User.Locale != "bg" || *first.User.DisplayName != "Ana B" {
			t.Errorf("profile = %+v", first.User)
		}
	})

	t.Run("a rejected token signs nobody in", func(t *testing.T) {
		f := newFixture(t)
		f.google.err = ErrTokenInvalid
		if _, err := f.svc.SignInWithProvider(ctx, ProviderGoogle, "t", "", nil, "en"); !errors.Is(err, ErrTokenInvalid) {
			t.Fatalf("err = %v", err)
		}
	})
}

func TestNewServiceNeedsASecret(t *testing.T) {
	if _, err := NewService(DefaultConfig(nil), NewMemoryStore(), nil, clock.System{}, nil); err == nil {
		t.Fatal("want an error")
	}
}
