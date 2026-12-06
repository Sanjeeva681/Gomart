export interface Review {
  id: number;
  order_id: number;
  user_id: number;
  reviewer_name: string;
  product_id?: number;
  product_title?: string;
  delivery_partner?: string;
  review_type: 'product' | 'delivery';
  rating: number;
  comment: string;
  created_at: string;
}

