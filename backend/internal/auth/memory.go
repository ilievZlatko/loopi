package auth

import (
	"bytes"
	"context"
	"sync"
	"time"

	"github.com/google/uuid"
)

// MemoryStore keeps the auth tables in memory. It is meant for tests and
// behaves like PostgresStore.
type MemoryStore struct {
	mu         sync.Mutex
	codes      []Code
	identities map[[2]string]uuid.UUID
	tokens     []RefreshToken
}

// NewMemoryStore returns an empty in-memory store.
func NewMemoryStore() *MemoryStore {
	return &MemoryStore{identities: map[[2]string]uuid.UUID{}}
}

// InsertCode implements Store.
func (m *MemoryStore) InsertCode(_ context.Context, c Code) error {
	m.mu.Lock()
	defer m.mu.Unlock()
	c.ID = uuid.Must(uuid.NewV7())
	m.codes = append(m.codes, c)
	return nil
}

// LatestCode implements Store.
func (m *MemoryStore) LatestCode(_ context.Context, email string) (Code, error) {
	m.mu.Lock()
	defer m.mu.Unlock()
	var latest *Code
	for i := range m.codes {
		c := &m.codes[i]
		if c.Email == email && (latest == nil || !c.CreatedAt.Before(latest.CreatedAt)) {
			latest = c
		}
	}
	if latest == nil {
		return Code{}, ErrNotFound
	}
	return *latest, nil
}

// CodeWindow implements Store.
func (m *MemoryStore) CodeWindow(_ context.Context, email string, since time.Time) (int, time.Time, error) {
	m.mu.Lock()
	defer m.mu.Unlock()
	sent, first := 0, since
	for _, c := range m.codes {
		if c.Email == email && c.CreatedAt.After(since) {
			if sent == 0 || c.CreatedAt.Before(first) {
				first = c.CreatedAt
			}
			sent++
		}
	}
	return sent, first, nil
}

// IncrementAttempts implements Store.
func (m *MemoryStore) IncrementAttempts(_ context.Context, id uuid.UUID) (int, error) {
	m.mu.Lock()
	defer m.mu.Unlock()
	for i := range m.codes {
		if m.codes[i].ID == id {
			m.codes[i].Attempts++
			return m.codes[i].Attempts, nil
		}
	}
	return 0, ErrNotFound
}

// ConsumeCode implements Store.
func (m *MemoryStore) ConsumeCode(_ context.Context, id uuid.UUID, at time.Time) (bool, error) {
	m.mu.Lock()
	defer m.mu.Unlock()
	for i := range m.codes {
		if m.codes[i].ID == id && m.codes[i].ConsumedAt == nil {
			m.codes[i].ConsumedAt = &at
			return true, nil
		}
	}
	return false, nil
}

// DeleteCodesBefore implements Store.
func (m *MemoryStore) DeleteCodesBefore(_ context.Context, before time.Time) error {
	m.mu.Lock()
	defer m.mu.Unlock()
	kept := m.codes[:0]
	for _, c := range m.codes {
		if !c.CreatedAt.Before(before) {
			kept = append(kept, c)
		}
	}
	m.codes = kept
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
