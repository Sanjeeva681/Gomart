package models

type Product struct {
	ProductId   uint    `gorm:"primaryKey"`
	Title       string  `json:"title"`
	Description string  `json:"description"`
	Price       float64 `json:"price"`
	Stock       int     `json:"stock"`
	Category    string   `json:"category"`
	ImageURL    string  `json:"image_url"`
}
