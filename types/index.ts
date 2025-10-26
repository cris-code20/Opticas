export interface Product {
  id: string
  name: string
  description: string
  price: number
  category: 'monturas' | 'cristales' | 'chequeo'
  image_url: string
  created_at: string
}

export interface BlogPost {
  id: string
  title: string
  content: string
  image_url: string
  created_at: string
  author: string
}

export interface QuotationItem {
  product: Product
  quantity: number
}

export interface Quotation {
  id: string
  items: QuotationItem[]
  total: number
  customer_name: string
  customer_email: string
  created_at: string
}