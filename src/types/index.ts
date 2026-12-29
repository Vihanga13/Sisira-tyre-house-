export type UserRole = 'ADMIN' | 'DELIVERY' | 'CUSTOMER';

export interface Address {
  id: string;
  label: string;
  recipientName: string;
  phone: string;
  line1: string;
  city: string;
  district: string;
  postalCode: string;
  isDefault: boolean;
}

export interface User {
  id: string;
  email: string;
  fullName: string;
  phone: string;
  role: UserRole;
  vehicleInfo?: string;
  addresses: Address[];
  createdAt: string;
  active: boolean;
}

export interface Brand {
  id: string;
  name: string;
  slug: string;
  country: string;
  description: string;
  visible: boolean;
  featured: boolean;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string;
  imageUrl: string;
  visible: boolean;
  displayOrder: number;
}

export interface TyreSpecification {
  width: number;
  aspectRatio: number;
  rimDiameter: number;
  loadIndex: string;
  speedRating: string;
  tyreType: 'Tubeless' | 'Tube Type' | 'Run Flat' | 'All-Terrain' | 'Highway Terrain' | 'Heavy Duty';
  vehicleCompatibility: string;
  seasonality: 'All-Season' | 'Highway' | 'All-Terrain' | 'Commercial';
  warrantyMonths: number;
}

export interface ProductReview {
  id: string;
  authorName: string;
  rating: number;
  comment: string;
  createdAt: string;
}

export interface Product {
  id: string;
  slug: string;
  sku: string;
  name: string;
  model: string;
  brandId: string;
  brandName: string;
  categoryId: string;
  categoryName: string;
  description: string;
  regularPrice: number;
  discountPrice?: number;
  stock: number;
  lowStockThreshold: number;
  available: boolean;
  featured: boolean;
  bestSeller: boolean;
  images: string[];
  spec: TyreSpecification;
  rating: number;
  reviewCount: number;
  reviews: ProductReview[];
  createdAt: string;
  updatedAt: string;
}

export interface CartItem {
  productId: string;
  quantity: number;
}

export type OrderStatus =
  | 'ORDER_PLACED'
  | 'ORDER_CONFIRMED'
  | 'PROCESSING'
  | 'READY_FOR_DISPATCH'
  | 'DISPATCHED'
  | 'OUT_FOR_DELIVERY'
  | 'DELIVERED'
  | 'CANCELLED'
  | 'DELIVERY_FAILED'
  | 'RETURNED';

export type PaymentMethod = 'PAYHERE' | 'COD' | 'BANK_TRANSFER';
export type PaymentStatus = 'PENDING' | 'PAID' | 'FAILED' | 'REFUNDED';

export interface OrderItem {
  productId: string;
  sku: string;
  name: string;
  brandName: string;
  sizeLabel: string;
  imageUrl: string;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
}

export interface TrackingEvent {
  id: string;
  status: OrderStatus;
  note: string;
  updatedBy: string;
  timestamp: string;
}

export interface DeliveryLocation {
  lat: number;
  lng: number;
  accuracy?: number;
  updatedAt: string;
}

export interface OrderDelivery {
  driverId?: string;
  driverName?: string;
  driverPhone?: string;
  acceptedByDriver: boolean;
  estimatedDeliveryDate?: string;
  deliveryNotes?: string;
  gpsEnabled: boolean;
  lastLocation?: DeliveryLocation;
}

export interface OrderCustomerInfo {
  fullName: string;
  email: string;
  phone: string;
  address: string;
  district: string;
  city: string;
  postalCode: string;
  instructions?: string;
}

export interface Order {
  id: string;
  orderNumber: string;
  userId?: string;
  customer: OrderCustomerInfo;
  items: OrderItem[];
  subtotal: number;
  discount: number;
  promoCode?: string;
  deliveryFee: number;
  total: number;
  status: OrderStatus;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  paymentReference: string;
  delivery: OrderDelivery;
  trackingHistory: TrackingEvent[];
  createdAt: string;
  updatedAt: string;
}

export interface PaymentRecord {
  id: string;
  orderId: string;
  orderNumber: string;
  customerName: string;
  amount: number;
  method: PaymentMethod;
  status: PaymentStatus;
  reference: string;
  gatewayMode: 'SANDBOX' | 'LIVE' | 'OFFLINE';
  createdAt: string;
  updatedAt: string;
}

export interface InventoryTransaction {
  id: string;
  productId: string;
  productName: string;
  sku: string;
  delta: number;
  previousStock: number;
  newStock: number;
  reason: 'ORDER_RESERVED' | 'ORDER_CANCELLED' | 'RESTOCK' | 'MANUAL_ADJUSTMENT';
  reference?: string;
  performedBy: string;
  createdAt: string;
}

export interface ContactEnquiry {
  id: string;
  name: string;
  email: string;
  phone: string;
  subject: string;
  message: string;
  status: 'NEW' | 'IN_PROGRESS' | 'RESOLVED';
  createdAt: string;
}

export interface Testimonial {
  id: string;
  authorName: string;
  role: string;
  vehicle: string;
  quote: string;
  rating: number;
}

export interface WebsiteContent {
  heroHeadline: string;
  heroSubheadline: string;
  promoBannerText: string;
  promoBannerActive: boolean;
  aboutIntro: string;
  aboutHistory: string;
  aboutMission: string;
  aboutVision: string;
  businessAddress: string;
  businessPhone: string;
  businessEmail: string;
  whatsappNumber: string;
  openingHours: string;
  locationNote: string;
  freeDeliveryThreshold: number;
  enablePayHere: boolean;
  enableCod: boolean;
  enableBankTransfer: boolean;
  bankTransferDetails: string;
  testimonials: Testimonial[];
}

export interface AuditLog {
  id: string;
  actorId: string;
  actorName: string;
  actorRole: UserRole;
  action: string;
  target: string;
  details: string;
  timestamp: string;
}

export interface NotificationItem {
  id: string;
  audience: 'ADMIN' | 'CUSTOMER' | 'DELIVERY';
  recipientId?: string;
  channel: 'IN_APP' | 'EMAIL' | 'WHATSAPP';
  title: string;
  message: string;
  read: boolean;
  createdAt: string;
}
