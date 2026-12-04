package users

import (
	"context"
	"sync"
	"time"

	"github.com/google/uuid"
)

// MemoryStore keeps users in memory. It is meant for tests.
type MemoryStore struct {
	mu    sync.Mutex
	users map[uuid.UUID]User
}

// NewMemoryStore returns an empty in-memory store.
func NewMemoryStore() *MemoryStore {
	return &MemoryStore{users: map[uuid.UUID]User{}}
}

// Get implements Store.
func (m *MemoryStore) Get(_ context.Context, id uuid.UUID) (User, error) {
	m.mu.Lock()
	defer m.mu.Unlock()
	u, ok := m.users[id]
	if !ok {
		return User{}, ErrNotFound
	}
	return u, nil
}

// GetByEmail implements Store.
func (m *MemoryStore) GetByEmail(_ context.Context, email string) (User, error) {
	m.mu.Lock()
	defer m.mu.Unlock()
	for _, u := range m.users {
		if u.Email != nil && *u.Email == email {
			return u, nil
		}
	}
	return User{}, ErrNotFound
}

// Insert implements Store.
func (m *MemoryStore) Insert(_ context.Context, nu NewUser, now time.Time) (User, bool, error) {
	m.mu.Lock()
	defer m.mu.Unlock()
	if nu.Email != nil {
		for _, u := range m.users {
			if u.Email != nil && *u.Email == *nu.Email {
				return User{}, false, nil
			}
		}
	}
	u := User{
		ID:          uuid.Must(uuid.NewV7()),
		Email:       nu.Email,
		DisplayName: nu.DisplayName,
		Role:        RoleRider,
		Locale:      nu.Locale,
		CreatedAt:   now,
	}
	m.users[u.ID] = u
	return u, true, nil
}

// SetRole changes a user's role, for tests of role-based access.
func (m *MemoryStore) SetRole(id uuid.UUID, role string) {
	m.mu.Lock()
	defer m.mu.Unlock()
	u := m.users[id]
	u.Role = role
	m.users[id] = u
}
