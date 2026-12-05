package users

import (
	"context"
	"errors"
	"time"

	"github.com/google/uuid"

	"loopi/backend/internal/platform/clock"
)

// Roles.
const (
	RoleRider     = "rider"
	RoleInspector = "inspector"
)

// Errors returned by the service.
var (
	ErrNotFound   = errors.New("user not found")
	ErrEmailTaken = errors.New("email already has an account")
)

// User is a Loopi account.
type User struct {
	ID          uuid.UUID
	Email       *string // normalised; nil when no verified email is known
	DisplayName *string
	Role        string
	Locale      string
	CreatedAt   time.Time
}

// NewUser holds the fields for creating an account.
type NewUser struct {
	Email       *string
	DisplayName *string
	Locale      string
}

// Store persists users.
type Store interface {
	Get(ctx context.Context, id uuid.UUID) (User, error)
	GetByEmail(ctx context.Context, email string) (User, error)
	// Insert creates a user. It returns false, and no error, when the email
	// already belongs to someone.
	Insert(ctx context.Context, u NewUser, now time.Time) (User, bool, error)
}

// Service is the users module's entry point.
type Service struct {
	store Store
	clock clock.Clock
}

// NewService returns a users service.
func NewService(store Store, c clock.Clock) *Service {
	return &Service{store: store, clock: c}
}

// Get returns a user by ID.
func (s *Service) Get(ctx context.Context, id uuid.UUID) (User, error) {
	return s.store.Get(ctx, id)
}

// FindOrCreateByEmail returns the user with this verified email, creating one
// when there is none. created reports whether the account is new.
func (s *Service) FindOrCreateByEmail(ctx context.Context, email string, displayName *string, locale string) (u User, created bool, err error) {
	u, err = s.store.GetByEmail(ctx, email)
	if err == nil {
		return u, false, nil
	}
	if !errors.Is(err, ErrNotFound) {
		return User{}, false, err
	}
	u, ok, err := s.store.Insert(ctx, NewUser{Email: &email, DisplayName: displayName, Locale: NormaliseLocale(locale)}, s.clock.Now())
	if err != nil {
		return User{}, false, err
	}
	if ok {
		return u, true, nil
	}
	// Another request created it in the meantime.
	u, err = s.store.GetByEmail(ctx, email)
	return u, false, err
}

// CreateWithEmail creates an account for an email that has none yet. It
// returns ErrEmailTaken when the email already belongs to someone.
func (s *Service) CreateWithEmail(ctx context.Context, email string, displayName *string, locale string) (User, error) {
	u, ok, err := s.store.Insert(ctx, NewUser{Email: &email, DisplayName: displayName, Locale: NormaliseLocale(locale)}, s.clock.Now())
	if err != nil {
		return User{}, err
	}
	if !ok {
		return User{}, ErrEmailTaken
	}
	return u, nil
}

// CreateWithoutEmail creates an account for a provider that shared no
// verified email.
func (s *Service) CreateWithoutEmail(ctx context.Context, displayName *string, locale string) (User, error) {
	u, _, err := s.store.Insert(ctx, NewUser{DisplayName: displayName, Locale: NormaliseLocale(locale)}, s.clock.Now())
	return u, err
}

// NormaliseLocale returns a supported locale, defaulting to English.
func NormaliseLocale(locale string) string {
	if locale == "bg" {
		return "bg"
	}
	return "en"
}
