package auth

import (
	"bytes"
	"context"
	"errors"
	"sync"
	"time"

	"github.com/google/uuid"
)

// MemoryStore keeps the auth tables in memory. It is meant for tests and
// behaves like PostgresStore.
type MemoryStore struct {
	mu         sync.Mutex
	passwords  map[uuid.UUID]PasswordCredential
	identities map[[2]string]uuid.UUID
	tokens     []RefreshToken
}

// NewMemoryStore returns an empty in-memory store.
func NewMemoryStore() *MemoryStore {
	return &MemoryStore{passwords: map[uuid.UUID]PasswordCredential{}, identities: map[[2]string]uuid.UUID{}}
}

// InsertPassword implements Store.
func (m *MemoryStore) InsertPassword(_ context.Context, userID uuid.UUID, hash string, _ time.Time) error {
	m.mu.Lock()
	defer m.mu.Unlock()
	if _, ok := m.passwords[userID]; ok {
		return errors.New("password already set")
	}
	m.passwords[userID] = PasswordCredential{UserID: userID, Hash: hash}
	return nil
}

// FindPassword implements Store.
func (m *MemoryStore) FindPassword(_ context.Context, userID uuid.UUID) (PasswordCredential, error) {
	m.mu.Lock()
	defer m.mu.Unlock()
	c, ok := m.passwords[userID]
	if !ok {
		return PasswordCredential{}, ErrNotFound
	}
	return c, nil
}

// SetPasswordFailures implements Store.
func (m *MemoryStore) SetPasswordFailures(_ context.Context, userID uuid.UUID, failures int, lockedUntil *time.Time, _ time.Time) error {
	m.mu.Lock()
	defer m.mu.Unlock()
	if c, ok := m.passwords[userID]; ok {
		c.FailedAttempts, c.LockedUntil = failures, lockedUntil
		m.passwords[userID] = c
	}
	return nil
}

// FindIdentity implements Store.
func (m *MemoryStore) FindIdentity(_ context.Context, provider, subject string) (uuid.UUID, error) {
	m.mu.Lock()
	defer m.mu.Unlock()
	id, ok := m.identities[[2]string{provider, subject}]
	if !ok {
		return uuid.Nil, ErrNotFound
	}
	return id, nil
}

// InsertIdentity implements Store.
func (m *MemoryStore) InsertIdentity(_ context.Context, userID uuid.UUID, provider, subject string, _ time.Time) error {
	m.mu.Lock()
	defer m.mu.Unlock()
	key := [2]string{provider, subject}
	if _, ok := m.identities[key]; !ok {
		m.identities[key] = userID
	}
	return nil
}

// InsertRefreshToken implements Store.
func (m *MemoryStore) InsertRefreshToken(_ context.Context, t RefreshToken) error {
	m.mu.Lock()
	defer m.mu.Unlock()
	t.ID = uuid.Must(uuid.NewV7())
	m.tokens = append(m.tokens, t)
	return nil
}

// FindRefreshToken implements Store.
func (m *MemoryStore) FindRefreshToken(_ context.Context, hash []byte) (RefreshToken, error) {
	m.mu.Lock()
	defer m.mu.Unlock()
	for _, t := range m.tokens {
		if bytes.Equal(t.Hash, hash) {
			return t, nil
		}
	}
	return RefreshToken{}, ErrNotFound
}

// RevokeRefreshToken implements Store.
func (m *MemoryStore) RevokeRefreshToken(_ context.Context, id uuid.UUID, at time.Time) (bool, error) {
	m.mu.Lock()
	defer m.mu.Unlock()
	for i := range m.tokens {
		if m.tokens[i].ID == id && m.tokens[i].RevokedAt == nil {
			m.tokens[i].RevokedAt = &at
			return true, nil
		}
	}
	return false, nil
}

// RevokeRefreshFamily implements Store.
func (m *MemoryStore) RevokeRefreshFamily(_ context.Context, familyID uuid.UUID, at time.Time) error {
	m.mu.Lock()
	defer m.mu.Unlock()
	for i := range m.tokens {
		if m.tokens[i].FamilyID == familyID && m.tokens[i].RevokedAt == nil {
			m.tokens[i].RevokedAt = &at
		}
	}
	return nil
}
