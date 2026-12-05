package controllers
import(
	"github.com/gofiber/fiber/v2"
    "project/database"
    "project/models"
)

type PaymentRequest struct {
    OrderID uint    `json:"order_id"`
    
}

func ProcessPayment(c *fiber.Ctx) error {

	var req PaymentRequest
	if err := c.BodyParser(&req); err != nil {
		return c.Status(400).JSON(fiber.Map{"error": "Invalid input"})
	}

	// Find order
	var order models.Order
	if err := database.DB.First(&order, req.OrderID).Error; err != nil {
		return c.Status(404).JSON(fiber.Map{"error": "Order not found"})
	}

	// Check if already paid
	if order.Status == "paid" {
		return c.Status(400).JSON(fiber.Map{"error": "Order already paid"})
	}

	// Use order.Total as payment amount
	paymentAmount := order.Total

	// Mock payment success
	order.Status = "paid"
	database.DB.Save(&order)

	return c.JSON(fiber.Map{
		"message":        "Payment successful",
		"payment_amount": paymentAmount,
		"order":          order,
	})
}