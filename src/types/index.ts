export type UserRole = 'cliente' | 'vendedor';

export interface UserProfile {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  address: string;
  addresses?: string[];
  avatarUrl: string;
  role: UserRole;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  iconName: string;
}

export interface Seller {
  id: string;
  name: string;
  role: string;
  avatarUrl: string;
  phone: string;
  rating: number;
}

export interface WeightOption {
  label: string;
  multiplier: number;
}

export interface Product {
  id: string;
  sellerId: string;
  categoryId: string;
  categoryName: string;
  name: string;
  description: string;
  priceBase: number;
  rating: number;
  reviewsCount: number;
  salesCount?: number;
  favoritesCount?: number;
  isFeatured: boolean;
  isVeg: boolean;
  discountPercentage: number;
  imageUrl: string;
  galleryUrls: string[];
  weights: WeightOption[];
  seller?: Seller;
}

export interface CartItem {
  product: Product;
  selectedWeight: string;
  unitPrice: number;
  quantity: number;
}

export type NavigationTab =
  | 'Inicio'
  | 'Explorar'
  | 'Favoritos'
  | 'Chat'
  | 'Perfil'
  | 'Mis Productos'
  | 'Nuevo Producto'
  | 'Pedidos';
export type ScreenName = 'Welcome' | 'Home' | 'ProductDetail';
