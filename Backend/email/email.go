package email

import (
	"fmt"
	"log"
	"os"
	"strings"
	"time"

	"github.com/sendgrid/sendgrid-go"
	"github.com/sendgrid/sendgrid-go/helpers/mail"
)

// formatearFecha convierte fecha de YYYY-MM-DD a DD-MM-YYYY
func formatearFecha(fechaISO string) string {
	// Parsear la fecha en formato ISO (YYYY-MM-DD)
	t, err := time.Parse("2006-01-02", strings.Split(fechaISO, "T")[0])
	if err != nil {
		log.Printf("Error parseando fecha %s: %v", fechaISO, err)
		return fechaISO // Devolver original si hay error
	}
	// Formatear como DD-MM-YYYY
	return t.Format("02-01-2006")
}

// EnviarEmailNuevaReserva envía un email a un asistente cuando se crea una reserva
// ACTUALIZADO: Ahora incluye botones para confirmar/rechazar asistencia
func EnviarEmailNuevaReserva(
	emailDestinatario string,
	nombreDestinatario string,
	nombreOrganizador string,
	motivo string,
	fecha string,
	horaInicio string,
	horaFin string,
	nombreSala string,
	token string, // NUEVO: Token único para confirmar/rechazar
) error {
	// Obtener configuración de SendGrid desde variables de entorno
	apiKey := os.Getenv("SENDGRID_API_KEY")
	fromEmail := os.Getenv("SENDGRID_FROM_EMAIL")
	fromName := os.Getenv("SENDGRID_FROM_NAME")
	appURL := os.Getenv("APP_URL")

	if apiKey == "" {
		return fmt.Errorf("SENDGRID_API_KEY no está configurada")
	}

	// Formatear fecha a DD-MM-YYYY
	fechaFormateada := formatearFecha(fecha)

	// Crear remitente
	from := mail.NewEmail(fromName, fromEmail)

	// Crear destinatario
	to := mail.NewEmail(nombreDestinatario, emailDestinatario)

	// Asunto del email
	subject := "Has sido invitado a una reunión"

	// URLs para confirmar/rechazar
	urlConfirmar := fmt.Sprintf("%s/confirmar-asistencia/%s?accion=confirmar", appURL, token)
	urlRechazar := fmt.Sprintf("%s/confirmar-asistencia/%s?accion=rechazar", appURL, token)

	// Contenido del email (texto plano)
	plainTextContent := fmt.Sprintf(`
Hola %s,

Has sido invitado a la siguiente reunión:

📅 Fecha: %s
🕒 Hora: %s - %s
🏢 Sala: %s
📝 Motivo: %s
👤 Organizador: %s

Por favor, confirma tu asistencia accediendo a:
Confirmar: %s
Rechazar: %s

---
Este es un mensaje automático del Sistema de Reservas de Salas.
`, nombreDestinatario, fechaFormateada, horaInicio, horaFin, nombreSala, motivo, nombreOrganizador, urlConfirmar, urlRechazar)

	// Contenido del email (HTML con botones)
	htmlContent := fmt.Sprintf(`
<!DOCTYPE html>
<html>
<head>
    <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
        .header { background-color: #009688; color: white; padding: 20px; text-align: center; border-radius: 5px 5px 0 0; }
        .content { background-color: #f9f9f9; padding: 20px; border: 1px solid #ddd; }
        .info-row { margin: 10px 0; padding: 10px; background-color: white; border-left: 4px solid #009688; }
        .footer { text-align: center; margin-top: 20px; font-size: 12px; color: #666; }
        .btn-container { 
            display: flex; 
            gap: 20px; 
            margin-top: 30px; 
            justify-content: center;
            padding: 0 20px;
        }
        .btn { 
            display: inline-block; 
            padding: 15px 35px; 
            text-decoration: none; 
            border-radius: 8px; 
            font-weight: bold; 
            text-align: center; 
            min-width: 140px;
            font-size: 16px;
            transition: all 0.3s ease;
        }
        .btn-confirmar { 
            background-color: #4CAF50; 
            color: white; 
            box-shadow: 0 4px 6px rgba(76, 175, 80, 0.3);
        }
        .btn-confirmar:hover { 
            background-color: #45a049;
            box-shadow: 0 6px 8px rgba(76, 175, 80, 0.4);
            transform: translateY(-2px);
        }
        .btn-rechazar { 
            background-color: #f44336; 
            color: white;
            box-shadow: 0 4px 6px rgba(244, 67, 54, 0.3);
        }
        .btn-rechazar:hover { 
            background-color: #da190b;
            box-shadow: 0 6px 8px rgba(244, 67, 54, 0.4);
            transform: translateY(-2px);
        }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>🗓️ Nueva Reunión Programada</h1>
        </div>
        <div class="content">
            <p>Hola <strong>%s</strong>,</p>
            <p>Has sido invitado a la siguiente reunión:</p>
            
            <div class="info-row">📅 <strong>Fecha:</strong> %s</div>
            <div class="info-row">🕒 <strong>Hora:</strong> %s - %s</div>
            <div class="info-row">🏢 <strong>Sala:</strong> %s</div>
            <div class="info-row">📝 <strong>Motivo:</strong> %s</div>
            <div class="info-row">👤 <strong>Organizador:</strong> %s</div>
            
            <div class="btn-container">
                <a href="%s" class="btn btn-confirmar">✅ Confirmar Asistencia</a>
                <a href="%s" class="btn btn-rechazar">❌ No Asistiré</a>
            </div>
        </div>
        <div class="footer">
            <p>Este es un mensaje automático del Sistema de Reservas de Salas.</p>
            <p>Si no puedes hacer clic en los botones, copia y pega este enlace en tu navegador:</p>
            <p style="font-size: 10px; word-break: break-all;">%s</p>
        </div>
    </div>
</body>
</html>
`, nombreDestinatario, fechaFormateada, horaInicio, horaFin, nombreSala, motivo, nombreOrganizador, urlConfirmar, urlRechazar, urlConfirmar)

	// Crear el mensaje
	message := mail.NewSingleEmail(from, subject, to, plainTextContent, htmlContent)

	// Enviar el email
	client := sendgrid.NewSendClient(apiKey)
	response, err := client.Send(message)

	if err != nil {
		log.Printf("Error al enviar email a %s: %v", emailDestinatario, err)
		return err
	}

	// Verificar respuesta
	if response.StatusCode >= 200 && response.StatusCode < 300 {
		log.Printf("✅ Email enviado correctamente a %s (Status: %d)", emailDestinatario, response.StatusCode)
		return nil
	}

	log.Printf("⚠️ SendGrid respondió con status %d para %s", response.StatusCode, emailDestinatario)
	return fmt.Errorf("SendGrid status code: %d", response.StatusCode)
}

// EnviarEmailCancelacionReserva envía un email cuando se cancela/elimina una reserva
func EnviarEmailCancelacionReserva(
	emailDestinatario string,
	nombreDestinatario string,
	nombreOrganizador string,
	motivo string,
	fecha string,
	horaInicio string,
	horaFin string,
	nombreSala string,
) error {
	apiKey := os.Getenv("SENDGRID_API_KEY")
	fromEmail := os.Getenv("SENDGRID_FROM_EMAIL")
	fromName := os.Getenv("SENDGRID_FROM_NAME")

	if apiKey == "" {
		return fmt.Errorf("SENDGRID_API_KEY no está configurada")
	}

	// Formatear fecha a DD-MM-YYYY
	fechaFormateada := formatearFecha(fecha)

	from := mail.NewEmail(fromName, fromEmail)
	to := mail.NewEmail(nombreDestinatario, emailDestinatario)
	subject := "Reunión cancelada"

	plainTextContent := fmt.Sprintf(`
Hola %s,

La siguiente reunión ha sido CANCELADA:

📅 Fecha: %s
🕒 Hora: %s - %s
🏢 Sala: %s
📝 Motivo: %s
👤 Organizador: %s

No necesitas realizar ninguna acción adicional.

---
Este es un mensaje automático del Sistema de Reservas de Salas.
`, nombreDestinatario, fechaFormateada, horaInicio, horaFin, nombreSala, motivo, nombreOrganizador)

	htmlContent := fmt.Sprintf(`
<!DOCTYPE html>
<html>
<head>
    <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
        .header { background-color: #f44336; color: white; padding: 20px; text-align: center; border-radius: 5px 5px 0 0; }
        .content { background-color: #f9f9f9; padding: 20px; border: 1px solid #ddd; }
        .info-row { margin: 10px 0; padding: 10px; background-color: white; border-left: 4px solid #f44336; text-decoration: line-through; color: #666; }
        .footer { text-align: center; margin-top: 20px; font-size: 12px; color: #666; }
        .alert { background-color: #ffebee; padding: 15px; border-left: 4px solid #f44336; margin: 15px 0; color: #c62828; font-weight: bold; }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>❌ Reunión Cancelada</h1>
        </div>
        <div class="content">
            <p>Hola <strong>%s</strong>,</p>
            
            <div class="alert">
                ⚠️ La siguiente reunión ha sido CANCELADA
            </div>
            
            <div class="info-row">📅 <strong>Fecha:</strong> %s</div>
            <div class="info-row">🕒 <strong>Hora:</strong> %s - %s</div>
            <div class="info-row">🏢 <strong>Sala:</strong> %s</div>
            <div class="info-row">📝 <strong>Motivo:</strong> %s</div>
            <div class="info-row">👤 <strong>Organizador:</strong> %s</div>
            
            <p style="margin-top: 20px; text-align: center; color: #666;">
                No necesitas realizar ninguna acción adicional.
            </p>
        </div>
        <div class="footer">
            <p>Este es un mensaje automático del Sistema de Reservas de Salas.</p>
        </div>
    </div>
</body>
</html>
`, nombreDestinatario, fechaFormateada, horaInicio, horaFin, nombreSala, motivo, nombreOrganizador)

	message := mail.NewSingleEmail(from, subject, to, plainTextContent, htmlContent)
	client := sendgrid.NewSendClient(apiKey)
	response, err := client.Send(message)

	if err != nil {
		log.Printf("Error al enviar email de cancelación a %s: %v", emailDestinatario, err)
		return err
	}

	if response.StatusCode >= 200 && response.StatusCode < 300 {
		log.Printf("✅ Email de cancelación enviado a %s (Status: %d)", emailDestinatario, response.StatusCode)
		return nil
	}

	return fmt.Errorf("SendGrid status code: %d", response.StatusCode)
}

// EnviarEmailModificacionReserva envía un email cuando se modifica una reserva
func EnviarEmailModificacionReserva(
	emailDestinatario string,
	nombreDestinatario string,
	nombreOrganizador string,
	motivo string,
	fecha string,
	horaInicio string,
	horaFin string,
	nombreSala string,
	cambiosRealizados string,
	token string, // NUEVO: Para permitir confirmar/rechazar después de modificación
) error {
	apiKey := os.Getenv("SENDGRID_API_KEY")
	fromEmail := os.Getenv("SENDGRID_FROM_EMAIL")
	fromName := os.Getenv("SENDGRID_FROM_NAME")
	appURL := os.Getenv("APP_URL")

	if apiKey == "" {
		return fmt.Errorf("SENDGRID_API_KEY no está configurada")
	}

	// Formatear fecha a DD-MM-YYYY
	fechaFormateada := formatearFecha(fecha)

	from := mail.NewEmail(fromName, fromEmail)
	to := mail.NewEmail(nombreDestinatario, emailDestinatario)
	subject := "Cambios en una reunión programada"

	// URLs para confirmar/rechazar
	urlConfirmar := fmt.Sprintf("%s/confirmar-asistencia/%s?accion=confirmar", appURL, token)
	urlRechazar := fmt.Sprintf("%s/confirmar-asistencia/%s?accion=rechazar", appURL, token)

	plainTextContent := fmt.Sprintf(`
Hola %s,

La reunión en la que estás invitado ha sido modificada.

CAMBIOS REALIZADOS:
%s

DATOS ACTUALIZADOS:
📅 Fecha: %s
🕒 Hora: %s - %s
🏢 Sala: %s
📝 Motivo: %s
👤 Organizador: %s

Confirma tu asistencia:
Confirmar: %s
Rechazar: %s
`, nombreDestinatario, cambiosRealizados, fechaFormateada, horaInicio, horaFin, nombreSala, motivo, nombreOrganizador, urlConfirmar, urlRechazar)

	htmlContent := fmt.Sprintf(`
<!DOCTYPE html>
<html>
<head>
    <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
        .header { background-color: #FF9800; color: white; padding: 20px; text-align: center; border-radius: 5px 5px 0 0; }
        .content { background-color: #f9f9f9; padding: 20px; border: 1px solid #ddd; }
        .info-row { margin: 10px 0; padding: 10px; background-color: white; border-left: 4px solid #FF9800; }
        .cambios { background-color: #fff3cd; padding: 15px; border-left: 4px solid #ffc107; margin: 15px 0; }
        .footer { text-align: center; margin-top: 20px; font-size: 12px; color: #666; }
        .btn-container { 
            display: flex; 
            gap: 20px; 
            margin-top: 30px; 
            justify-content: center;
            padding: 0 20px;
        }
        .btn { 
            display: inline-block; 
            padding: 15px 35px; 
            text-decoration: none; 
            border-radius: 8px; 
            font-weight: bold; 
            text-align: center; 
            min-width: 140px;
            font-size: 16px;
            transition: all 0.3s ease;
        }
        .btn-confirmar { 
            background-color: #4CAF50; 
            color: white;
            box-shadow: 0 4px 6px rgba(76, 175, 80, 0.3);
        }
        .btn-confirmar:hover { 
            background-color: #45a049;
            box-shadow: 0 6px 8px rgba(76, 175, 80, 0.4);
            transform: translateY(-2px);
        }
        .btn-rechazar { 
            background-color: #f44336; 
            color: white;
            box-shadow: 0 4px 6px rgba(244, 67, 54, 0.3);
        }
        .btn-rechazar:hover { 
            background-color: #da190b;
            box-shadow: 0 6px 8px rgba(244, 67, 54, 0.4);
            transform: translateY(-2px);
        }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>⚠️ Reunión Modificada</h1>
        </div>
        <div class="content">
            <p>Hola <strong>%s</strong>,</p>
            <p>La reunión en la que estás invitado ha sido modificada:</p>
            
            <div class="cambios">
                <strong>Cambios realizados:</strong><br>
                %s
            </div>
            
            <h3>Datos actualizados:</h3>
            <div class="info-row">📅 <strong>Fecha:</strong> %s</div>
            <div class="info-row">🕒 <strong>Hora:</strong> %s - %s</div>
            <div class="info-row">🏢 <strong>Sala:</strong> %s</div>
            <div class="info-row">📝 <strong>Motivo:</strong> %s</div>
            <div class="info-row">👤 <strong>Organizador:</strong> %s</div>
            
            <div class="btn-container">
                <a href="%s" class="btn btn-confirmar">✅ Confirmar Asistencia</a>
                <a href="%s" class="btn btn-rechazar">❌ No Asistiré</a>
            </div>
        </div>
        <div class="footer">
            <p>Este es un mensaje automático del Sistema de Reservas de Salas.</p>
        </div>
    </div>
</body>
</html>
`, nombreDestinatario, cambiosRealizados, fechaFormateada, horaInicio, horaFin, nombreSala, motivo, nombreOrganizador, urlConfirmar, urlRechazar)

	message := mail.NewSingleEmail(from, subject, to, plainTextContent, htmlContent)
	client := sendgrid.NewSendClient(apiKey)
	response, err := client.Send(message)

	if err != nil {
		log.Printf("Error al enviar email a %s: %v", emailDestinatario, err)
		return err
	}

	if response.StatusCode >= 200 && response.StatusCode < 300 {
		log.Printf("✅ Email de modificación enviado a %s (Status: %d)", emailDestinatario, response.StatusCode)
		return nil
	}

	return fmt.Errorf("SendGrid status code: %d", response.StatusCode)
}