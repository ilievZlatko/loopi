package auth

import (
	"crypto/hmac"
	"crypto/rand"
	"crypto/sha256"
	"fmt"
	"math/big"
	"net/mail"
	"strings"
	"time"

	platformmail "loopi/backend/internal/platform/mail"
)

const maxEmailLength = 254

// NormaliseEmail trims and lower-cases an address and checks its shape.
func NormaliseEmail(raw string) (string, error) {
	email := strings.ToLower(strings.TrimSpace(raw))
	if email == "" || len(email) > maxEmailLength {
		return "", ErrInvalidEmail
	}
	addr, err := mail.ParseAddress(email)
	if err != nil || addr.Address != email || !strings.Contains(email[strings.LastIndex(email, "@"):], ".") {
		return "", ErrInvalidEmail
	}
	return email, nil
}

// newCode returns a random 6-digit code.
func newCode() (string, error) {
	n, err := rand.Int(rand.Reader, big.NewInt(1_000_000))
	if err != nil {
		return "", err
	}
	return fmt.Sprintf("%06d", n.Int64()), nil
}

// hashCode keys the hash with a server secret. A plain hash of six digits
// would be reversed in a moment by trying all million codes.
func hashCode(key []byte, email, code string) []byte {
	mac := hmac.New(sha256.New, key)
	mac.Write([]byte(email))
	mac.Write([]byte{0})
	mac.Write([]byte(code))
	return mac.Sum(nil)
}

// codeEmail builds the sign-in email in the user's language.
func codeEmail(to, code, locale string, ttl time.Duration) platformmail.Message {
	minutes := int(ttl.Minutes())
	if locale == "bg" {
		return platformmail.Message{
			To:      to,
			Subject: "Код за вход в Loopi: " + code,
			Text: fmt.Sprintf("Кодът ви за вход в Loopi е %s.\n\n"+
				"Валиден е %d минути. Ако не сте го поискали, просто пренебрегнете този имейл.\n\n"+
				"Loopi е демо приложение. Билетите не са валидни в реалния транспорт.\n", code, minutes),
		}
	}
	return platformmail.Message{
		To:      to,
		Subject: "Your Loopi code: " + code,
		Text: fmt.Sprintf("Your Loopi sign-in code is %s.\n\n"+
			"It works for %d minutes. If you didn't ask for it, you can ignore this email.\n\n"+
			"Loopi is a demo app. Tickets are not valid on real vehicles.\n", code, minutes),
	}
}
