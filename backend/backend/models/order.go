package models

import (
	"time"

	"gorm.io/gorm"
)

type Order struct {
	gorm.Model
	UserID             uint
	Total              float64
	Status             string
	DeliveryPartner    string
	DeliveryPhone      string
	TrackingStatus     string
	ExpectedDeliveryAt *time.Time
	Discount           float64
	CouponCode         string
	Items              []OrderItem `gorm:"foreignKey:OrderID"`
	Payment            Payment     `gorm:"foreignKey:OrderID"`
}

type OrderItem struct {
	gorm.Model
	OrderID            uint
	ProductID          uint
	Product            Product `gorm:"foreignKey:ProductID"`
	Quantity           int
	Price              float64
	ExpectedDeliveryAt *time.Time
}
// type OrderItem struct {
// 	Id        uint `gorm:"primaryKey"`
// 	OrderId   uint
// 	ProductId uint
// 	Quantity  int
// 	Price     float64
// }
