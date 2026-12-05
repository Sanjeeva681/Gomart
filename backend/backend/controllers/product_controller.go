package controllers

import (
	"strconv"

	"github.com/gofiber/fiber/v2"
	"project/database"
	"project/models"
)
func GetAllProducts(c *fiber.Ctx) error {

     // Filtering query params
    category := c.Query("category")
    min := c.Query("min_price")
    max := c.Query("max_price")

    var products []models.Product

    // Start query
    query := database.DB.Model(&models.Product{})

    if category != "" {
        query = query.Where("category = ?", category)
    }

    if min != "" && max != "" {
        query = query.Where("price BETWEEN ? AND ?", min, max)
    }
     // 🔍 Search by title
     search := c.Query("search") 
    if search != "" {
        query = query.Where("title ILIKE ?", "%"+search+"%")
    }

    // Pagination
    page, err := strconv.Atoi(c.Query("page", "1"))
    if err != nil || page < 1 {
        page = 1
    }

    limit, err := strconv.Atoi(c.Query("limit", "10"))
    if err != nil || limit < 1 {
        limit = 10
    }

    offset := (page - 1) * limit
    // Apply pagination
    result := query.Limit(limit).Offset(offset).Find(&products)
    if result.Error != nil {
        return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{
            "error": "Failed to retrieve products",
        })
    }

    return c.JSON(fiber.Map{
        "page":     page,
        "limit":    limit,
        "products": products,
    })
}

func GetProduct(c *fiber.Ctx) error {
    idParam := c.Params("id")
    id, err := strconv.Atoi(idParam)
    if err != nil {
        return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "Invalid product ID"})
    }

    var product models.Product
    result := database.DB.First(&product, id)
    if result.Error != nil {
        return c.Status(fiber.StatusNotFound).JSON(fiber.Map{"error": "Product not found"})
    }

    return c.JSON(product)
}

func CreateProduct(c *fiber.Ctx) error {
    var product models.Product

    if err := c.BodyParser(&product); err != nil {
        return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "Invalid request body"})
    }

    result := database.DB.Create(&product)
    if result.Error != nil {
        return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{"error": "Failed to create product"})
    }

    return c.Status(fiber.StatusCreated).JSON(product)
}

func UpdateProduct(c *fiber.Ctx) error {
    idParam := c.Params("id")
    id, err := strconv.Atoi(idParam)
    if err != nil {
        return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "Invalid product ID"})
    }

    var product models.Product
    result := database.DB.First(&product, id)
    if result.Error != nil {
        return c.Status(fiber.StatusNotFound).JSON(fiber.Map{"error": "Product not found"})
    }

    var updateData models.Product
    if err := c.BodyParser(&updateData); err != nil {
        return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "Invalid request body"})
    }

    product.Title = updateData.Title
    product.Description = updateData.Description
    product.Price = updateData.Price
    product.Stock = updateData.Stock

    saveResult := database.DB.Save(&product)
    if saveResult.Error != nil {
        return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{"error": "Failed to update product"})
    }

    return c.JSON(product)
}

func DeleteProduct(c *fiber.Ctx) error {
    idParam := c.Params("id")
    id, err := strconv.Atoi(idParam)
    if err != nil {
        return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "Invalid product ID"})
    }

    var product models.Product
    result := database.DB.First(&product, id)
    if result.Error != nil {
        return c.Status(fiber.StatusNotFound).JSON(fiber.Map{"error": "Product not found"})
    }

    deleteResult := database.DB.Delete(&product)
    if deleteResult.Error != nil {
        return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{"error": "Failed to delete product"})
    }

    return c.Status(fiber.StatusNoContent).JSON(fiber.Map{"message": "Product Deleted"})
}