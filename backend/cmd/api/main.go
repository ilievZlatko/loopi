// Command api runs the Loopi HTTP API.
package main

import (
	"context"
	"crypto/rand"
	"errors"
	"log/slog"
	"net/http"
	"os"
	"os/signal"
	"syscall"
	"time"

	"loopi/backend/internal/auth"
	"loopi/backend/internal/platform/clock"
	"loopi/backend/internal/platform/config"
	"loopi/backend/internal/platform/db"
	"loopi/backend/internal/platform/mail"
	"loopi/backend/internal/server"
	"loopi/backend/internal/users"
)

const shutdownTimeout = 10 * time.Second

func main() {
	logger := slog.New(slog.NewJSONHandler(os.Stdout, nil))
	cfg, err := config.Load()
	if err == nil {
		err = run(logger, cfg)
	}
	if err != nil {
		logger.Error("api stopped", "error", err)
		os.Exit(1)
	}
}

func run(logger *slog.Logger, cfg config.Config) error {
	ctx, stop := signal.NotifyContext(context.Background(), os.Interrupt, syscall.SIGTERM)
	defer stop()

	pool, err := db.Open(ctx, cfg.DatabaseURL)
	if err != nil {
		return errors.Join(err, errors.New("is the database running? Try `make up`"))
	}
	defer pool.Close()
	if err := db.Migrate(ctx, pool, logger); err != nil {
		return err
	}

	secret := cfg.AuthSecret
	if len(secret) == 0 {
		secret = make([]byte, 32)
		_, _ = rand.Read(secret)
		logger.Warn("LOOPI_AUTH_SECRET is not set: using a random one, so access tokens end on restart")
	}

	c := clock.System{}
	providers := map[string]auth.IDTokenVerifier{}
	if len(cfg.GoogleClientIDs) > 0 {
		v, err := auth.NewGoogleVerifier(ctx, cfg.GoogleClientIDs, c)
		if err != nil {
			return err
		}
		providers[auth.ProviderGoogle] = v
	}
	if len(cfg.AppleClientIDs) > 0 {
		v, err := auth.NewAppleVerifier(ctx, cfg.AppleClientIDs, c)
		if err != nil {
			return err
		}
		providers[auth.ProviderApple] = v
	}
	logger.Info("sign-in providers",
		"google", providers[auth.ProviderGoogle] != nil,
		"apple", providers[auth.ProviderApple] != nil)

	usersSvc := users.NewService(users.NewPostgresStore(pool), c)
	authSvc, err := auth.NewService(
		auth.DefaultConfig(secret),
		auth.NewPostgresStore(pool),
		usersSvc,
		mail.SMTP{Addr: cfg.SMTPAddr, From: cfg.MailFrom},
		c,
		providers,
	)
	if err != nil {
		return err
	}

	srv := &http.Server{
		Addr:              cfg.HTTPAddr,
		Handler:           server.New(logger, c, server.Modules{Auth: authSvc, Users: usersSvc}),
		ReadHeaderTimeout: 5 * time.Second,
		ReadTimeout:       15 * time.Second,
		WriteTimeout:      30 * time.Second,
		IdleTimeout:       60 * time.Second,
	}

	serveErr := make(chan error, 1)
	go func() {
		logger.Info("api listening", "addr", cfg.HTTPAddr)
		serveErr <- srv.ListenAndServe()
	}()

	select {
	case err := <-serveErr:
		return err
	case <-ctx.Done():
	}

	shutdownCtx, cancel := context.WithTimeout(context.Background(), shutdownTimeout)
	defer cancel()
	if err := srv.Shutdown(shutdownCtx); err != nil {
		return err
	}
	if err := <-serveErr; !errors.Is(err, http.ErrServerClosed) {
		return err
	}
	logger.Info("api shut down cleanly")
	return nil
}
