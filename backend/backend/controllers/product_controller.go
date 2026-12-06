package controllers

import (
	"bytes"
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

    // if min != "" && max != "" {
    //     query = query.Where("price BETWEEN ? AND ?", min, max)
    // }

    if min != "" {
        query = query.Where("price >= ?", min)
    }

    if max != "" {
        query = query.Where("price <= ?", max)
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
    body := bytes.TrimSpace(c.Body())
    if len(body) == 0 {
        return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{
            "error": "Empty request body",
        })
    }

    if body[0] == '[' {
        var products []models.Product
        if err := c.BodyParser(&products); err != nil {
            return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{
                "error": "Invalid request body: " + err.Error(),
            })
        }
        if len(products) == 0 {
            return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{
                "error": "No products provided",
            })
        }
        if err := database.DB.Create(&products).Error; err != nil {
            return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{
                "error": "Failed to create products",
            })
        }
        return c.Status(fiber.StatusCreated).JSON(fiber.Map{
            "message":  "Products created successfully",
            "count":    len(products),
            "products": products,
        })
    }

    var product models.Product
    if err := c.BodyParser(&product); err != nil {
        return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{
            "error": "Invalid request body: " + err.Error(),
        })
    }
    if err := database.DB.Create(&product).Error; err != nil {
        return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{
            "error": "Failed to create product",
        })
    }
    return c.Status(fiber.StatusCreated).JSON(product)
}


// func UpdateProduct(c *fiber.Ctx) error {
//     idParam := c.Params("id")
//     id, err := strconv.Atoi(idParam)
//     if err != nil {
//         return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "Invalid product ID"})
//     }

//     var product models.Product
//     result := database.DB.First(&product, id)
//     if result.Error != nil {
//         return c.Status(fiber.StatusNotFound).JSON(fiber.Map{"error": "Product not found"})
//     }

//     var updateData models.Product
//     if err := c.BodyParser(&updateData); err != nil {
//         return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "Invalid request body"})
//     }

//     product.Title = updateData.Title
//     product.Description = updateData.Description
//     product.Price = updateData.Price
//     product.Stock = updateData.Stock

//     saveResult := database.DB.Save(&product)
//     if saveResult.Error != nil {
//         return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{"error": "Failed to update product"})
//     }

//     return c.JSON(product)
// }

func UpdateProduct(c *fiber.Ctx) error {
    id, err := strconv.Atoi(c.Params("id"))
    if err != nil || id < 1 {
        return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{
            "error": "Invalid product ID",
        })
    }

    var product models.Product

    if err := database.DB.First(&product, id).Error; err != nil {
        return c.Status(fiber.StatusNotFound).JSON(fiber.Map{
            "error": "Product not found",
        })
    }

    var updateData struct {
        Title       *string  `json:"title"`
        Description *string  `json:"description"`
        Price       *float64 `json:"price"`
        Stock       *int     `json:"stock"`
        Category    *string  `json:"category"`
        ImageURL    *string  `json:"image_url"`
    }

    if err := c.BodyParser(&updateData); err != nil {
        return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{
            "error": "Invalid request body",
        })
    }

    updates := map[string]interface{}{}

    if updateData.Title != nil {
        updates["title"] = *updateData.Title
    }
    if updateData.Description != nil {
        updates["description"] = *updateData.Description
    }
    if updateData.Price != nil {
        updates["price"] = *updateData.Price
    }
    if updateData.Stock != nil {
        updates["stock"] = *updateData.Stock
    }
    if updateData.Category != nil {
        updates["category"] = *updateData.Category
    }
    if updateData.ImageURL != nil {
        updates["image_url"] = *updateData.ImageURL
    }

    if len(updates) == 0 {
        return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{
            "error": "No fields provided for update",
        })
    }

    if err := database.DB.Model(&product).Updates(updates).Error; err != nil {
        return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{
            "error": "Failed to update product",
        })
    }

    database.DB.First(&product, id)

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

    // return c.Status(fiber.StatusNoContent).JSON(fiber.Map{"message": "Product Deleted"})
    return c.SendStatus(fiber.StatusNoContent)
}