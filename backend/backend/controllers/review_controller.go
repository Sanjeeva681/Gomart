package controllers

import (
	"strconv"
	"strings"
	"time"

	"github.com/gofiber/fiber/v2"
	"github.com/golang-jwt/jwt/v4"
	"project/database"
	"project/models"
)

type CreateReviewInput struct {
	OrderID    uint   `json:"order_id"`
	ProductID  *uint  `json:"product_id"`
	ReviewType string `json:"review_type"` // "product" or "delivery"
	Rating     int    `json:"rating"`
	Comment    string `json:"comment"`
}

type ReviewResponse struct {
	ID              uint      `json:"id"`
	OrderID         uint      `json:"order_id"`
	UserID          uint      `json:"user_id"`
	ReviewerName    string    `json:"reviewer_name"`
	ProductID       *uint     `json:"product_id,omitempty"`
	ProductTitle    string    `json:"product_title,omitempty"`
	DeliveryPartner string    `json:"delivery_partner,omitempty"`
	ReviewType      string    `json:"review_type"`
	Rating          int       `json:"rating"`
	Comment         string    `json:"comment"`
	CreatedAt       time.Time `json:"created_at"`
}

func toReviewResponse(r models.Review) ReviewResponse {
	reviewerName := "Go-Mart Customer"
	if strings.TrimSpace(r.User.Name) != "" {
		reviewerName = r.User.Name
	}

	var productTitle string
	if r.Product != nil {
		productTitle = r.Product.Title
	}

	return ReviewResponse{
		ID:              r.ID,
		OrderID:         r.OrderID,
		UserID:          r.UserID,
		ReviewerName:    reviewerName,
		ProductID:       r.ProductID,
		ProductTitle:    productTitle,
		DeliveryPartner: r.DeliveryPartner,
		ReviewType:      r.ReviewType,
		Rating:          r.Rating,
		Comment:         r.Comment,
		CreatedAt:       r.CreatedAt,
	}
}

func extractUserID(c *fiber.Ctx) (uint, bool) {
	userClaims, ok := c.Locals("user").(jwt.MapClaims)
	if !ok {
		return 0, false
	}
	userIDFloat, ok := userClaims["user_id"].(float64)
	if !ok {
		return 0, false
	}
	return uint(userIDFloat), true
}

// CreateReview allows a customer to review a product or delivery partner after order delivery.
func CreateReview(c *fiber.Ctx) error {
	userID, ok := extractUserID(c)
	if !ok {
		return c.Status(fiber.StatusUnauthorized).JSON(fiber.Map{"error": "Missing or invalid JWT claims"})
	}

	var input CreateReviewInput
	if err := c.BodyParser(&input); err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "Invalid JSON input"})
	}

	input.ReviewType = strings.ToLower(strings.TrimSpace(input.ReviewType))
	input.Comment = strings.TrimSpace(input.Comment)

	if input.OrderID == 0 {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "order_id is required"})
	}
	if input.ReviewType != "product" && input.ReviewType != "delivery" {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "review_type must be 'product' or 'delivery'"})
	}
	if input.Rating < 1 || input.Rating > 5 {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "rating must be between 1 and 5"})
	}
	if input.Comment == "" {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "Please write a review comment"})
	}

	var order models.Order
	if err := database.DB.Preload("Items").Where("id = ? AND user_id = ?", input.OrderID, userID).First(&order).Error; err != nil {
		return c.Status(fiber.StatusNotFound).JSON(fiber.Map{"error": "Order not found"})
	}

	if order.TrackingStatus != "Delivered" && order.Status != "success" {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "Reviews can only be submitted after the order is delivered"})
	}

	review := models.Review{
		UserID:     userID,
		OrderID:    order.ID,
		ReviewType: input.ReviewType,
		Rating:     input.Rating,
		Comment:    input.Comment,
	}

	if input.ReviewType == "product" {
		if input.ProductID == nil || *input.ProductID == 0 {
			return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "product_id is required for product reviews"})
		}

		inOrder := false
		for _, item := range order.Items {
			if item.ProductID == *input.ProductID {
				inOrder = true
				break
			}
		}
		if !inOrder {
			return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "Product is not part of this order"})
		}

		var existingCount int64
		database.DB.Model(&models.Review{}).
			Where("user_id = ? AND order_id = ? AND product_id = ? AND review_type = ?", userID, order.ID, *input.ProductID, "product").
			Count(&existingCount)
		if existingCount > 0 {
			return c.Status(fiber.StatusConflict).JSON(fiber.Map{"error": "You have already reviewed this product for this order"})
		}

		review.ProductID = input.ProductID
	} else {
		var existingCount int64
		database.DB.Model(&models.Review{}).
			Where("user_id = ? AND order_id = ? AND review_type = ?", userID, order.ID, "delivery").
			Count(&existingCount)
		if existingCount > 0 {
			return c.Status(fiber.StatusConflict).JSON(fiber.Map{"error": "You have already reviewed the delivery partner for this order"})
		}

		partner := strings.TrimSpace(order.DeliveryPartner)
		if partner == "" {
			partner = "Speedy Delivery Co."
		}
		review.DeliveryPartner = partner
	}

	if err := database.DB.Create(&review).Error; err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{"error": "Failed to save review"})
	}

	database.DB.Preload("User").Preload("Product").First(&review, review.ID)

	return c.Status(fiber.StatusCreated).JSON(fiber.Map{
		"message": "Review submitted successfully",
		"review":  toReviewResponse(review),
	})
}

// GetAllReviews returns public reviews visible to all Go-Mart users, with optional filters.
func GetAllReviews(c *fiber.Ctx) error {
	query := database.DB.Model(&models.Review{}).Preload("User").Preload("Product")

	reviewType := strings.ToLower(strings.TrimSpace(c.Query("type")))
	if reviewType == "product" || reviewType == "delivery" {
		query = query.Where("review_type = ?", reviewType)
	}

	if productIDStr := c.Query("product_id"); productIDStr != "" {
		productID, err := strconv.Atoi(productIDStr)
		if err != nil || productID < 1 {
			return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "Invalid product_id"})
		}
		query = query.Where("product_id = ?", productID)
	}

	if partner := strings.TrimSpace(c.Query("delivery_partner")); partner != "" {
		query = query.Where("delivery_partner = ?", partner)
	}

	var reviews []models.Review
	if err := query.Order("created_at desc").Find(&reviews).Error; err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{"error": "Failed to load reviews"})
	}

	resp := make([]ReviewResponse, 0, len(reviews))
	for _, r := range reviews {
		resp = append(resp, toReviewResponse(r))
	}

	return c.JSON(fiber.Map{
		"reviews": resp,
	})
}

// GetProductReviews returns all public reviews and average rating for a single product.
func GetProductReviews(c *fiber.Ctx) error {
	id, err := strconv.Atoi(c.Params("id"))
	if err != nil || id < 1 {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "Invalid product ID"})
	}

	var reviews []models.Review
	if err := database.DB.Preload("User").Preload("Product").
		Where("product_id = ? AND review_type = ?", id, "product").
		Order("created_at desc").Find(&reviews).Error; err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{"error": "Failed to load product reviews"})
	}

	resp := make([]ReviewResponse, 0, len(reviews))
	totalRating := 0
	for _, r := range reviews {
		resp = append(resp, toReviewResponse(r))
		totalRating += r.Rating
	}

	var average float64
	if len(resp) > 0 {
		average = float64(totalRating) / float64(len(resp))
	}

	return c.JSON(fiber.Map{
		"product_id":     id,
		"average_rating": average,
		"total_reviews":  len(resp),
		"reviews":        resp,
	})
}

// GetOrderReviews returns reviews submitted by the logged-in user for a specific order.
func GetOrderReviews(c *fiber.Ctx) error {
	userID, ok := extractUserID(c)
	if !ok {
		return c.Status(fiber.StatusUnauthorized).JSON(fiber.Map{"error": "Missing or invalid JWT claims"})
	}

	orderID, err := strconv.Atoi(c.Params("id"))
	if err != nil || orderID < 1 {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "Invalid order ID"})
	}

	var order models.Order
	if err := database.DB.Where("id = ? AND user_id = ?", orderID, userID).First(&order).Error; err != nil {
		return c.Status(fiber.StatusNotFound).JSON(fiber.Map{"error": "Order not found"})
	}

	var reviews []models.Review
	if err := database.DB.Preload("User").Preload("Product").
		Where("order_id = ? AND user_id = ?", orderID, userID).
		Order("created_at desc").Find(&reviews).Error; err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{"error": "Failed to load order reviews"})
	}

	resp := make([]ReviewResponse, 0, len(reviews))
	for _, r := range reviews {
		resp = append(resp, toReviewResponse(r))
	}

	return c.JSON(fiber.Map{
		"reviews": resp,
	})
}

