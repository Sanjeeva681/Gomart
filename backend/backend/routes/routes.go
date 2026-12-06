package routes

import (
	"github.com/gofiber/fiber/v2"
	"project/controllers"
	"project/middleware"
)

func SetupRoutes(app *fiber.App) {
	app.Post("/register", controllers.RegisterUser)
	app.Post("/login", controllers.LoginUser)
	app.Get("/users", controllers.GetAllUsers)
	app.Get("/api/test", func(c *fiber.Ctx) error {
		return c.SendString("Routes working")
	})

	// Product
	app.Get("/products", controllers.GetAllProducts)
	app.Get("/products/:id", controllers.GetProduct)
	app.Post("/products", middleware.JWTProtected(), middleware.AdminOnly(), controllers.CreateProduct)
	app.Put("/products/:id", middleware.JWTProtected(), middleware.AdminOnly(), controllers.UpdateProduct)
	app.Delete("/products/:id", middleware.JWTProtected(), middleware.AdminOnly(), controllers.DeleteProduct)

	// Cart
	cart := app.Group("/cart", middleware.JWTProtected())
	cart.Post("/add", controllers.AddToCart)
	cart.Delete("/remove/:id", controllers.RemoveCartItem)
	cart.Get("/get", controllers.ViewCart)
	cart.Post("/apply-coupon", controllers.ApplyCoupon)

	// Coupon
	app.Post("/coupons", middleware.JWTProtected(), middleware.AdminOnly(), controllers.CreateCoupon)
	app.Get("/coupons", controllers.GetCoupons)
	app.Get("/coupon/:id", controllers.GetCouponByCode)
	app.Delete("/coupons/:id", middleware.JWTProtected(), middleware.AdminOnly(), controllers.DeleteCoupon)

	//Orders
	orders := app.Group("/orders", middleware.JWTProtected())
	orders.Post("/order", controllers.CreateOrder)
	orders.Get("/get/order", controllers.GetOrders)
	orders.Put("/:id/receive", controllers.ReceiveOrder)

	//allorders
	app.Get("/admin/orders",middleware.JWTProtected(), middleware.AdminOnly(), controllers.GetAllOrders)


	//payment
	app.Post("/payment", middleware.JWTProtected(), controllers.ProcessPayment)

	// Reviews (public read for all Go-Mart users, protected write after delivery)
	app.Get("/reviews", controllers.GetAllReviews)
	app.Get("/products/:id/reviews", controllers.GetProductReviews)
	app.Post("/reviews", middleware.JWTProtected(), controllers.CreateReview)
	app.Get("/orders/:id/reviews", middleware.JWTProtected(), controllers.GetOrderReviews)
}
