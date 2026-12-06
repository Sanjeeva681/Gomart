package controllers

import (
	"fmt"
	"math/rand"
	"strconv"
	"strings"
	"time"

	"project/database"
	"project/models"

	"github.com/gofiber/fiber/v2"
	"github.com/golang-jwt/jwt/v4"
)

// estimateProductDeliveryTime generates a realistic random delivery date/time based on product category and title.
func estimateProductDeliveryTime(product models.Product, orderTime time.Time) time.Time {
	text := strings.ToLower(product.Category + " " + product.Title)

	minDays, maxDays := 2, 5
	switch {
	case strings.Contains(text, "grocery") || strings.Contains(text, "food") || strings.Contains(text, "essential"):
		minDays, maxDays = 1, 2
	case strings.Contains(text, "laptop") || strings.Contains(text, "macbook") || strings.Contains(text, "television") || strings.Contains(text, "tv") || strings.Contains(text, "appliance"):
		minDays, maxDays = 3, 6
	case strings.Contains(text, "mobile") || strings.Contains(text, "phone") || strings.Contains(text, "watch") || strings.Contains(text, "earbud") || strings.Contains(text, "headphone") || strings.Contains(text, "electronics"):
		minDays, maxDays = 2, 4
	case strings.Contains(text, "fashion") || strings.Contains(text, "clothing") || strings.Contains(text, "kurti") || strings.Contains(text, "jacket") || strings.Contains(text, "shoe") || strings.Contains(text, "footwear"):
		minDays, maxDays = 3, 5
	}

	days := minDays + rand.Intn(maxDays-minDays+1)
	hour := 10 + rand.Intn(10) // 10:00 AM to 7:00 PM
	minute := rand.Intn(2) * 30

	target := orderTime.AddDate(0, 0, days)
	return time.Date(target.Year(), target.Month(), target.Day(), hour, minute, 0, 0, orderTime.Location())
}

// Input struct
type OrderInput struct {
	PaymentMethod string `json:"payment_method"`
	CouponCode    string `json:"coupon_code"`
}

func CreateOrder(c *fiber.Ctx) error {

	//Get user from JWT
	userClaims, ok := c.Locals("user").(jwt.MapClaims)
	if !ok {
		return c.Status(401).JSON(fiber.Map{"error": "Invalid token"})
	}

	userIDFloat, ok := userClaims["user_id"].(float64)
	if !ok {
		return c.Status(401).JSON(fiber.Map{"error": "Invalid user ID"})
	}

	userID := uint(userIDFloat)
	fmt.Println("UserID:", userID)

	//Parse request body
	var input OrderInput
	if err := c.BodyParser(&input); err != nil {
		return c.Status(400).JSON(fiber.Map{"error": "Invalid input"})
	}

	//Start DB transaction
	tx := database.DB.Begin()

	// 🔴 If something fails → rollback
	defer func() {
		if r := recover(); r != nil {
			tx.Rollback()
		}
	}()

	//Get user's cart
	var cart models.Cart
	if err := tx.Preload("Items.Product").
		Where("user_id = ?", userID).
		First(&cart).Error; err != nil {
		tx.Rollback()
		return c.Status(404).JSON(fiber.Map{"error": "Cart not found"})
	}

	if len(cart.Items) == 0 {
		tx.Rollback()
		return c.Status(400).JSON(fiber.Map{"error": "Cart is empty"})
	}

	var orderItems []models.OrderItem
	var total float64
	now := time.Now()
	var maxExpectedDelivery time.Time

	//Process cart items
	for _, ci := range cart.Items {

		product := ci.Product

		// Check stock
		if product.Stock < ci.Quantity {
			tx.Rollback()
			return c.Status(400).JSON(fiber.Map{
				"error": product.Title + " is out of stock",
			})
		}

		// Reduce stock
		product.Stock -= ci.Quantity
		if err := tx.Save(&product).Error; err != nil {
			tx.Rollback()
			return c.Status(500).JSON(fiber.Map{"error": "Stock update failed"})
		}

		expectedAt := estimateProductDeliveryTime(product, now)
		if maxExpectedDelivery.IsZero() || expectedAt.After(maxExpectedDelivery) {
			maxExpectedDelivery = expectedAt
		}

		orderItems = append(orderItems, models.OrderItem{
			ProductID:          ci.ProductID,
			Quantity:           ci.Quantity,
			Price:              ci.Price,
			ExpectedDeliveryAt: &expectedAt,
		})

		total += float64(ci.Quantity) * ci.Price
	}

	var discountAmount float64
	var coupon models.Coupon

	if input.CouponCode != "" {
		if err := tx.Where("code = ?", input.CouponCode).First(&coupon).Error; err == nil {
			if total >= coupon.MinCartValue && coupon.TimesUsed < coupon.UsageLimit {
				if coupon.Type == "percent" {
					discountAmount = (float64(coupon.Discount) / 100) * total
				} else {
					discountAmount = float64(coupon.Discount)
				}
				if discountAmount > total {
					discountAmount = total
				}
				coupon.TimesUsed += 1
				tx.Save(&coupon)
			}
		}
	}

	finalTotal := total - discountAmount

	//Create order
	order := models.Order{
		UserID:             userID,
		Total:              finalTotal,
		Discount:           discountAmount,
		CouponCode:         input.CouponCode,
		Status:             "pending",
		DeliveryPartner:    "Speedy Delivery Co.",
		DeliveryPhone:      "+1 (555) 123-4567",
		TrackingStatus:     "Order Placed",
		ExpectedDeliveryAt: &maxExpectedDelivery,
	}

	if err := tx.Create(&order).Error; err != nil {
		tx.Rollback()
		return c.Status(500).JSON(fiber.Map{"error": "Failed to create order"})
	}

	// Assign OrderID to items
	for i := range orderItems {
		orderItems[i].OrderID = order.ID
	}

	//Save order items
	if err := tx.Create(&orderItems).Error; err != nil {
		tx.Rollback()
		return c.Status(500).JSON(fiber.Map{"error": "Failed to create order items"})
	}

	//Payment logic
	paymentStatus := "pending"
	if input.PaymentMethod != "COD" {
		paymentStatus = "success"
	}

	payment := models.Payment{
		OrderID:       order.ID,
		PaymentMethod: input.PaymentMethod,
		Status:        paymentStatus,
		Amount:        total,
	}

	if err := tx.Create(&payment).Error; err != nil {
		tx.Rollback()
		return c.Status(500).JSON(fiber.Map{"error": "Payment failed"})
	}

	// Clear cart
	if err := tx.Where("cart_id = ?", cart.ID).Delete(&models.CartItem{}).Error; err != nil {
		tx.Rollback()
		return c.Status(500).JSON(fiber.Map{"error": "Failed to clear cart"})
	}

	cart.Total = 0
	if err := tx.Save(&cart).Error; err != nil {
		tx.Rollback()
		return c.Status(500).JSON(fiber.Map{"error": "Failed to update cart"})
	}

	//Commit transaction
	tx.Commit()

	//Load full order with relations
	database.DB.Preload("Items.Product").Preload("Payment").First(&order, order.ID)

	return c.Status(201).JSON(fiber.Map{
		"message": "Order created successfully",
		"order":   order,
	})
}

// GetOrders retrieves a list of a user's orders
func GetOrders(c *fiber.Ctx) error {
	userIdStr := c.Query("user_id")
	userId, err := strconv.Atoi(userIdStr)
	if err != nil || userId < 1 {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "Invalid user ID"})
	}

	var orders []models.Order
	if err := database.DB.Preload("Items.Product").Preload("Payment").Where("user_id = ?", userId).Order("created_at desc").Find(&orders).Error; err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{"error": "Failed to get orders"})
	}

	for i := range orders {
		fmt.Println("Created At:", orders[i].CreatedAt, "Time Since:", time.Since(orders[i].CreatedAt))
		updated := false
		if time.Since(orders[i].CreatedAt) > 40*time.Second {
			if orders[i].TrackingStatus == "Order Placed" || orders[i].TrackingStatus == "Shipped" {
				orders[i].TrackingStatus = "Out for Delivery"
				updated = true
			}
		} else if time.Since(orders[i].CreatedAt) > 20*time.Second {
			if orders[i].TrackingStatus == "Order Placed" {
				orders[i].TrackingStatus = "Shipped"
				updated = true
			}
		}

		if updated {
			database.DB.Save(&orders[i])
		}
	}

	return c.JSON(orders)
}
func GetAllOrders(c *fiber.Ctx) error {

	var orders []models.Order

	if err := database.DB.Preload("Items.Product").Preload("Payment").Order("created_at desc").Find(&orders).Error; err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{
			"error": "Failed to get orders",
		})
	}

	for i := range orders {
		updated := false
		if time.Since(orders[i].CreatedAt) > 40*time.Second {
			if orders[i].TrackingStatus == "Order Placed" || orders[i].TrackingStatus == "Shipped" {
				orders[i].TrackingStatus = "Out for Delivery"
				updated = true
			}
		} else if time.Since(orders[i].CreatedAt) > 20*time.Second {
			if orders[i].TrackingStatus == "Order Placed" {
				orders[i].TrackingStatus = "Shipped"
				updated = true
			}
		}

		if updated {
			database.DB.Save(&orders[i])
		}
	}

	return c.JSON(orders)
}

// ReceiveOrder marks an order and its payment as success
func ReceiveOrder(c *fiber.Ctx) error {
	orderIdStr := c.Params("id")
	orderId, err := strconv.Atoi(orderIdStr)
	if err != nil || orderId < 1 {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "Invalid order ID"})
	}

	//Get user from JWT to ensure they own the order
	userClaims, ok := c.Locals("user").(jwt.MapClaims)
	if !ok {
		return c.Status(401).JSON(fiber.Map{"error": "Invalid token"})
	}
	userIDFloat, ok := userClaims["user_id"].(float64)
	if !ok {
		return c.Status(401).JSON(fiber.Map{"error": "Invalid user ID"})
	}
	userID := uint(userIDFloat)

	tx := database.DB.Begin()

	var order models.Order
	if err := tx.Where("id = ? AND user_id = ?", orderId, userID).First(&order).Error; err != nil {
		tx.Rollback()
		return c.Status(fiber.StatusNotFound).JSON(fiber.Map{"error": "Order not found"})
	}

	order.Status = "success"
	order.TrackingStatus = "Delivered"
	if err := tx.Save(&order).Error; err != nil {
		tx.Rollback()
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{"error": "Failed to update order"})
	}

	var payment models.Payment
	if err := tx.Where("order_id = ?", order.ID).First(&payment).Error; err == nil {
		payment.Status = "success"
		if err := tx.Save(&payment).Error; err != nil {
			tx.Rollback()
			return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{"error": "Failed to update payment"})
		}
	}

	tx.Commit()

	return c.JSON(fiber.Map{"message": "Order marked as received successfully"})
}
