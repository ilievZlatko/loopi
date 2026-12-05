package users

import (
	"context"
	"errors"
	"testing"
	"time"

	"loopi/backend/internal/platform/clock"
)

func TestCreateWithEmail(t *testing.T) {
	ctx := context.Background()
	svc := NewService(NewMemoryStore(), clock.NewFake(time.Date(2026, 12, 5, 9, 0, 0, 0, time.UTC)))
	name := "Ana"

	u, err := svc.CreateWithEmail(ctx, "ana@example.com", &name, "bg")
	if err != nil {
		t.Fatal(err)
	}
	if u.Email == nil || *u.Email != "ana@example.com" || u.DisplayName == nil || *u.DisplayName != "Ana" || u.Locale != "bg" {
		t.Errorf("created %+v", u)
	}
	if _, err := svc.CreateWithEmail(ctx, "ana@example.com", nil, "en"); !errors.Is(err, ErrEmailTaken) {
		t.Errorf("second account: err = %v, want ErrEmailTaken", err)
	}
}
