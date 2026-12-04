package auth

import (
	"context"
	"errors"
	"regexp"
	"sync"
	"testing"
	"time"

	"loopi/backend/internal/platform/clock"
	"loopi/backend/internal/platform/mail"
	"loopi/backend/internal/users"
)

var testSecret = []byte("test-secret-that-is-at-least-32-bytes-long")

// fakeMailer keeps sent messages so tests can read the codes.
type fakeMailer struct {
	mu   sync.Mutex
	sent []mail.Message
	err  error
}

func (m *fakeMailer) Send(_ context.Context, msg mail.Message) error {
	m.mu.Lock()
	defer m.mu.Unlock()
	if m.err != nil {
		return m.err
	}
	m.sent = append(m.sent, msg)
	return nil
}

var sixDigits = regexp.MustCompile(`\b\d{6}\b`)

// lastCode returns the code in the newest email.
func (m *fakeMailer) lastCode(t *testing.T) string {
	t.Helper()
	m.mu.Lock()
	defer m.mu.Unlock()
	if len(m.sent) == 0 {
		t.Fatal("no email was sent")
	}
	code := sixDigits.FindString(m.sent[len(m.sent)-1].Text)
	if code == "" {
		t.Fatal("the email has no 6-digit code")
	}
	return code
}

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
	mailer *fakeMailer
	clock  *clock.Fake
	google *fakeVerifier
}

func newFixture(t *testing.T) *fixture {
	t.Helper()
	c := clock.NewFake(time.Date(2026, 12, 4, 9, 0, 0, 0, time.UTC))
	f := &fixture{
		store:  NewMemoryStore(),
		users:  users.NewService(users.NewMemoryStore(), c),
		mailer: &fakeMailer{},
		clock:  c,
		google: &fakeVerifier{},
	}
	svc, err := NewService(DefaultConfig(testSecret), f.store, f.users, f.mailer, c,
		map[string]IDTokenVerifier{ProviderGoogle: f.google})
	if err != nil {
		t.Fatal(err)
	}
	f.svc = svc
	return f
}

// signIn requests and verifies a code for email.
func (f *fixture) signIn(t *testing.T, email string) Session {
	t.Helper()
	ctx := context.Background()
	if _, err := f.svc.RequestCode(ctx, email, "en"); err != nil {
		t.Fatalf("RequestCode: %v", err)
	}
	s, err := f.svc.VerifyCode(ctx, email, f.mailer.lastCode(t), nil, "en")
	if err != nil {
		t.Fatalf("VerifyCode: %v", err)
	}
	return s
}

func wrongCode(right string) string {
	if right == "000000" {
		return "111111"
	}
	return "000000"
}

func TestRequestCode(t *testing.T) {
	ctx := context.Background()

	t.Run("sends a code to the normalised address in the user's language", func(t *testing.T) {
		f := newFixture(t)
		sent, err := f.svc.RequestCode(ctx, "  Rider@Example.COM ", "bg")
		if err != nil {
			t.Fatal(err)
		}
		if sent.ResendAfter != time.Minute || sent.ExpiresIn != 10*time.Minute {
			t.Errorf("got %+v", sent)
		}
		msg := f.mailer.sent[0]
		if msg.To != "rider@example.com" {
			t.Errorf("to = %q", msg.To)
		}
		if want := "Код за вход в Loopi: " + f.mailer.lastCode(t); msg.Subject != want {
			t.Errorf("subject = %q, want %q", msg.Subject, want)
		}
	})

	t.Run("rejects malformed emails", func(t *testing.T) {
		f := newFixture(t)
		for _, email := range []string{"", "nope", "a@b", "Name <a@b.com>", "a@b.com\r\nBcc: x@y.z"} {
			if _, err := f.svc.RequestCode(ctx, email, "en"); !errors.Is(err, ErrInvalidEmail) {
				t.Errorf("%q: err = %v, want ErrInvalidEmail", email, err)
			}
		}
		if len(f.mailer.sent) != 0 {
			t.Error("an email was sent")
		}
	})

	t.Run("waits 60 seconds between codes", func(t *testing.T) {
		f := newFixture(t)
		if _, err := f.svc.RequestCode(ctx, "a@example.com", "en"); err != nil {
			t.Fatal(err)
		}
		f.clock.Advance(20 * time.Second)
		_, err := f.svc.RequestCode(ctx, "a@example.com", "en")
		var limited *RateLimitError
		if !errors.As(err, &limited) || limited.RetryAfter != 40*time.Second {
			t.Fatalf("err = %v, want a 40 s rate limit", err)
		}
		f.clock.Advance(40 * time.Second)
		if _, err := f.svc.RequestCode(ctx, "a@example.com", "en"); err != nil {
			t.Fatalf("after the wait: %v", err)
		}
	})

	t.Run("allows 5 codes an hour", func(t *testing.T) {
		f := newFixture(t)
		for i := range 5 {
			if _, err := f.svc.RequestCode(ctx, "a@example.com", "en"); err != nil {
				t.Fatalf("code %d: %v", i+1, err)
			}
			f.clock.Advance(2 * time.Minute)
		}
		_, err := f.svc.RequestCode(ctx, "a@example.com", "en")
		var limited *RateLimitError
		// The first code was sent 10 minutes ago, so it leaves the window in 50.
		if !errors.As(err, &limited) || limited.RetryAfter != 50*time.Minute {
			t.Fatalf("err = %v, want a 50 min rate limit", err)
		}
	})

	t.Run("reports a mail failure", func(t *testing.T) {
		f := newFixture(t)
		f.mailer.err = errors.New("smtp down")
		if _, err := f.svc.RequestCode(ctx, "a@example.com", "en"); err == nil {
			t.Fatal("want an error")
		}
	})
}

func TestVerifyCode(t *testing.T) {
	ctx := context.Background()

	t.Run("creates the account on first sign-in and finds it after", func(t *testing.T) {
		f := newFixture(t)
		first := f.signIn(t, "Rider@Example.com")
		if !first.IsNewUser || first.User.Email == nil || *first.User.Email != "rider@example.com" {
			t.Fatalf("first sign-in: %+v", first)
		}
		f.clock.Advance(2 * time.Minute)
		second := f.signIn(t, "rider@example.com")
		if second.IsNewUser || second.User.ID != first.User.ID {
			t.Fatalf("second sign-in made a new account: %+v", second)
		}
	})

	t.Run("the name from the form is kept only when the account is new", func(t *testing.T) {
		f := newFixture(t)
		verify := func(name string) Session {
			t.Helper()
			if _, err := f.svc.RequestCode(ctx, "ana@example.com", "en"); err != nil {
				t.Fatal(err)
			}
			s, err := f.svc.VerifyCode(ctx, "ana@example.com", f.mailer.lastCode(t), &name, "en")
			if err != nil {
				t.Fatal(err)
			}
			return s
		}
		first := verify("Ana")
		if !first.IsNewUser || first.User.DisplayName == nil || *first.User.DisplayName != "Ana" {
			t.Fatalf("new account: %+v", first.User)
		}
		f.clock.Advance(2 * time.Minute)
		second := verify("Someone Else")
		if second.IsNewUser || *second.User.DisplayName != "Ana" {
			t.Fatalf("existing account was renamed: %+v", second.User)
		}
	})

	t.Run("a wrong code counts as an attempt", func(t *testing.T) {
		f := newFixture(t)
		if _, err := f.svc.RequestCode(ctx, "a@example.com", "en"); err != nil {
			t.Fatal(err)
		}
		code := f.mailer.lastCode(t)
		for i := range 4 {
			if _, err := f.svc.VerifyCode(ctx, "a@example.com", wrongCode(code), nil, "en"); !errors.Is(err, ErrCodeInvalid) {
				t.Fatalf("attempt %d: err = %v, want ErrCodeInvalid", i+1, err)
			}
		}
		if _, err := f.svc.VerifyCode(ctx, "a@example.com", wrongCode(code), nil, "en"); !errors.Is(err, ErrTooManyAttempts) {
			t.Fatalf("5th attempt: err = %v, want ErrTooManyAttempts", err)
		}
		if _, err := f.svc.VerifyCode(ctx, "a@example.com", code, nil, "en"); !errors.Is(err, ErrTooManyAttempts) {
			t.Fatalf("right code after lock-out: err = %v, want ErrTooManyAttempts", err)
		}
	})

	t.Run("a code expires after 10 minutes", func(t *testing.T) {
		f := newFixture(t)
		if _, err := f.svc.RequestCode(ctx, "a@example.com", "en"); err != nil {
			t.Fatal(err)
		}
		f.clock.Advance(10 * time.Minute)
		if _, err := f.svc.VerifyCode(ctx, "a@example.com", f.mailer.lastCode(t), nil, "en"); !errors.Is(err, ErrCodeExpired) {
			t.Fatalf("err = %v, want ErrCodeExpired", err)
		}
	})

	t.Run("a code works once", func(t *testing.T) {
		f := newFixture(t)
		f.signIn(t, "a@example.com")
		if _, err := f.svc.VerifyCode(ctx, "a@example.com", f.mailer.lastCode(t), nil, "en"); !errors.Is(err, ErrCodeExpired) {
			t.Fatalf("err = %v, want ErrCodeExpired", err)
		}
	})

	t.Run("a new code replaces the old one", func(t *testing.T) {
		f := newFixture(t)
		if _, err := f.svc.RequestCode(ctx, "a@example.com", "en"); err != nil {
			t.Fatal(err)
		}
		old := f.mailer.lastCode(t)
		f.clock.Advance(time.Minute)
		if _, err := f.svc.RequestCode(ctx, "a@example.com", "en"); err != nil {
			t.Fatal(err)
		}
		if old == f.mailer.lastCode(t) {
			t.Skip("both codes happened to be equal")
		}
		if _, err := f.svc.VerifyCode(ctx, "a@example.com", old, nil, "en"); !errors.Is(err, ErrCodeInvalid) {
			t.Fatalf("err = %v, want ErrCodeInvalid", err)
		}
	})

	t.Run("no code requested", func(t *testing.T) {
		f := newFixture(t)
		if _, err := f.svc.VerifyCode(ctx, "a@example.com", "123456", nil, "en"); !errors.Is(err, ErrCodeExpired) {
			t.Fatalf("err = %v, want ErrCodeExpired", err)
		}
	})

	t.Run("codes are stored only as a keyed hash", func(t *testing.T) {
		f := newFixture(t)
		if _, err := f.svc.RequestCode(ctx, "a@example.com", "en"); err != nil {
			t.Fatal(err)
		}
		stored, _ := f.store.LatestCode(ctx, "a@example.com")
		if string(stored.Hash) == f.mailer.lastCode(t) || len(stored.Hash) != 32 {
			t.Fatalf("stored hash looks wrong: %x", stored.Hash)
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

	other, err := NewService(DefaultConfig([]byte("another-secret-that-is-32-bytes-long!!")), f.store, f.users, f.mailer, f.clock, nil)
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
		tablet := f.signIn(t, "a@example.com")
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
	if _, err := NewService(DefaultConfig(nil), NewMemoryStore(), nil, nil, clock.System{}, nil); err == nil {
		t.Fatal("want an error")
	}
}
