// Package ratelimit counts requests per key in fixed windows, in memory.
// It suits one API process; a shared store would be needed for several.
package ratelimit

import (
	"sync"
	"time"

	"loopi/backend/internal/platform/clock"
)

// Limiter allows up to Limit events per key in each window.
type Limiter struct {
	limit  int
	window time.Duration
	clock  clock.Clock

	mu      sync.Mutex
	buckets map[string]*bucket
	sweptAt time.Time
}

type bucket struct {
	start time.Time
	count int
}

// New returns a limiter that allows limit events per key per window.
func New(limit int, window time.Duration, c clock.Clock) *Limiter {
	return &Limiter{limit: limit, window: window, clock: c, buckets: map[string]*bucket{}}
}

// Allow records an event for key. It returns false, and how long until the
// window resets, when the key is over its limit.
func (l *Limiter) Allow(key string) (bool, time.Duration) {
	now := l.clock.Now()
	l.mu.Lock()
	defer l.mu.Unlock()

	l.sweep(now)
	b, ok := l.buckets[key]
	if !ok || now.Sub(b.start) >= l.window {
		l.buckets[key] = &bucket{start: now, count: 1}
		return true, 0
	}
	if b.count >= l.limit {
		return false, b.start.Add(l.window).Sub(now)
	}
	b.count++
	return true, 0
}

// sweep drops finished windows now and then, so memory stays bounded.
func (l *Limiter) sweep(now time.Time) {
	if now.Sub(l.sweptAt) < l.window {
		return
	}
	for key, b := range l.buckets {
		if now.Sub(b.start) >= l.window {
			delete(l.buckets, key)
		}
	}
	l.sweptAt = now
}
