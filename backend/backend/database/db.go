package database

import (
	"fmt"
	"log"
	"os"

	"gorm.io/driver/postgres"
	"gorm.io/gorm"
	"project/models"
)

var DB *gorm.DB

func ConnectDb() {
	dsn := os.Getenv("DB_DSN")

	fmt.Println("Connecting to PostgreSQL database...")

	if dsn == "" {
		log.Fatal("DB_DSN is empty. Check your .env file")
	}

	db, err := gorm.Open(postgres.New(postgres.Config{
		DSN:                  dsn,
		PreferSimpleProtocol: true,
	}), &gorm.Config{})

	if err != nil {
		log.Fatal("failed to connect to database:", err)
	}

	DB = db

	DB.AutoMigrate(
		&models.User{},
		&models.Product{},
		&models.Cart{},
		&models.CartItem{},
		&models.Order{},
		&models.OrderItem{},
		&models.Coupon{},
		&models.Payment{},
		&models.Review{},
	)

	fmt.Println("Database connected successfully")
}
