package models

import "gorm.io/gorm"

type Payment struct {
    gorm.Model
    OrderID       uint
    PaymentMethod string
    Status        string
    Amount        float64
}