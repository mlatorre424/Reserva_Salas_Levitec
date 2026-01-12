package database

//aquí definimos las funciones para conectar y desconectar la base de datos, pero no las ejecuta eso lo hace en el main (punto de entrada app)

import (
	"database/sql"
	"fmt"
	"log"
	"os"

	_ "github.com/go-sql-driver/mysql"
)

var DB *sql.DB

// Estructura para la configuración de la base de datos
type DBConfig struct {
	Host     string
	Port     string
	User     string
	Password string
	DBName   string
}

// ConnectDB establece la conexión con la base de datos
func ConnectDB() error {
	// Configuración de tu base de datos
config := DBConfig{
    Host:     os.Getenv("DB_HOST"),
    Port:     os.Getenv("DB_PORT"),
    User:     os.Getenv("DB_USER"),
    Password: os.Getenv("DB_PASSWORD"),
    DBName:   os.Getenv("DB_NAME"),
}
if config.Host == "" || config.User == "" || config.Password == "" || config.DBName == "" {
    log.Fatal("Variables de entorno de base de datos no definidas")
}

	// Crear el string de conexión (DSN - Data Source Name)
	// Formato: usuario:contraseña@tcp(host:puerto)/nombre_bd?parseTime=true
	dsn := fmt.Sprintf("%s:%s@tcp(%s:%s)/%s?parseTime=true", //llamada para abrir la conexión mediante e fmt.Sprintf
		config.User,
		config.Password,
		config.Host,
		config.Port,
		config.DBName,
	)

	// Abrir la conexión
	var err error
	DB, err = sql.Open("mysql", dsn)
	if err != nil {
		return fmt.Errorf("error al abrir la conexión: %v", err)
	}

	log.Println("✅ Conexión exitosa a la base de datos")
	return nil
}

// CloseDB cierra la conexión con la base de datos
func CloseDB() {
	if DB != nil {
		DB.Close()
		log.Println("Conexión a la base de datos cerrada")
	}
}
