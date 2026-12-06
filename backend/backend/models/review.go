package models

import "gorm.io/gorm"

type Review struct {
	gorm.Model
	UserID          uint     `gorm:"not null;index"`
	User            User     `gorm:"foreignKey:UserID"`
	OrderID         uint     `gorm:"not null;index"`
	Order           Order    `gorm:"foreignKey:OrderID"`
	ProductID       *uint    `gorm:"index"`
	Product         *Product `gorm:"foreignKey:ProductID"`
	DeliveryPartner string   `gorm:"index"`
	ReviewType      string   `gorm:"not null;index"` // "product" or "delivery"
	Rating          int      `gorm:"not null"`
	Comment         string   `gorm:"type:text"`
}

