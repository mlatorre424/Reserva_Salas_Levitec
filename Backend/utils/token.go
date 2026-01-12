package utils

import (
	"crypto/rand"
	"encoding/hex"
)

// GenerarToken genera un token aleatorio único de 64 caracteres
func GenerarToken() (string, error) {
	bytes := make([]byte, 32) // 32 bytes = 64 caracteres en hex
	if _, err := rand.Read(bytes); err != nil {
		return "", err
	}
	return hex.EncodeToString(bytes), nil
}