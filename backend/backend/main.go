package main

import (
	"log"

	"time"

	"project/database"
	"project/models"
	"project/routes"
	"github.com/gofiber/fiber/v2"
	"github.com/gofiber/fiber/v2/middleware/cors"
	"github.com/joho/godotenv"
)

func main() {

	if err := godotenv.Load(); err != nil {
		log.Println("No .env file found, using environment variables")
	}

	database.ConnectDb()

	// Clean up duplicate Laptop(M5) product by updating it to Wireless Earbuds,
	// which prevents foreign key constraint violations (SQLSTATE 23503).
	var dupProduct models.Product
	database.DB.Where("title = ? OR title = ?", "Laptop(M5)", "Laptop (M5)").Limit(1).Find(&dupProduct)
	if dupProduct.ProductId != 0 {
		database.DB.Model(&dupProduct).Updates(map[string]interface{}{
			"title":       "Wireless Earbuds",
			"description": "High-fidelity sound with noise cancellation and long battery life.",
			"price":       199.99,
			"stock":       120,
			"category":    "Electronics",
		})
	}

	// Clean up duplicate Wireless Earbuds products if more than one exists.
	var earbuds []models.Product
	database.DB.Where("title = ?", "Wireless Earbuds").Find(&earbuds)
	if len(earbuds) > 1 {
		keepID := earbuds[0].ProductId
		// Find which one has references to keep it
		for _, ep := range earbuds {
			var cartCount int64
			database.DB.Model(&models.CartItem{}).Where("product_id = ?", ep.ProductId).Count(&cartCount)
			var orderCount int64
			database.DB.Model(&models.OrderItem{}).Where("product_id = ?", ep.ProductId).Count(&orderCount)
			if cartCount > 0 || orderCount > 0 {
				keepID = ep.ProductId
				break
			}
		}
		// Delete other duplicate(s)
		for _, ep := range earbuds {
			if ep.ProductId != keepID {
				database.DB.Where("product_id = ?", ep.ProductId).Delete(&models.CartItem{})
				database.DB.Where("product_id = ?", ep.ProductId).Delete(&models.OrderItem{})
				database.DB.Delete(&ep)
			}
		}
	} else if len(earbuds) == 0 {
		// Add replacement product (Wireless Earbuds) if it doesn't exist at all
		database.DB.Create(&models.Product{
			Title:       "Wireless Earbuds",
			Description: "High-fidelity sound with noise cancellation and long battery life.",
			Price:       199.99,
			Stock:       120,
			Category:    "Electronics",
		})
	}

	// Seed or update default coupon for testing
	var count int64
	database.DB.Model(&models.Coupon{}).Where("code = ?", "SAVE10").Count(&count)
	if count == 0 {
		database.DB.Create(&models.Coupon{
			Code:         "SAVE10",
			Discount:     10,
			Type:         "percent",
			MinCartValue: 0,
			Expirydate:   time.Now().AddDate(0, 2, 0),
			UsageLimit:   1000,
		})
	} else {
		// If it exists, ensure its properties are fully correct
		database.DB.Model(&models.Coupon{}).Where("code = ?", "SAVE10").Updates(map[string]interface{}{
			"discount":       10,
			"type":           "percent",
			"min_cart_value": 0,
			"expirydate":     time.Now().AddDate(0, 2, 0),
			"usage_limit":    1000,
		})
	}

	app := fiber.New()

	app.Use(cors.New(cors.Config{
		AllowOrigins: "https://gomart-frontend.vercel.app,http://localhost:5173",
		AllowHeaders: "Origin, Content-Type, Accept, Authorization",
	}))

	routes.SetupRoutes(app)
	log.Fatal(app.Listen(":4000"))
	
}