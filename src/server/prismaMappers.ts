import {
  Seasonality as PrismaSeasonality,
  TyreType as PrismaTyreType,
  type Address as PrismaAddress,
  type AuditLog as PrismaAuditLog,
  type Brand as PrismaBrand,
  type Category as PrismaCategory,
  type ContactEnquiry as PrismaContactEnquiry,
  type InventoryTransaction as PrismaInventoryTransaction,
  type NotificationItem as PrismaNotificationItem,
  type Order as PrismaOrder,
  type OrderDelivery as PrismaOrderDelivery,
  type OrderItem as PrismaOrderItem,
  type PaymentRecord as PrismaPaymentRecord,
  type Product as PrismaProduct,
  type ProductReview as PrismaProductReview,
  type ProductSpec as PrismaProductSpec,
  type StoreSettings as PrismaStoreSettings,
  type Testimonial as PrismaTestimonial,
  type TrackingEvent as PrismaTrackingEvent,
  type User as PrismaUser,
} from '@prisma/client';
import type {
  Address,
  AuditLog,
  Brand,
  Category,
  ContactEnquiry,
  InventoryTransaction,
  NotificationItem,
  Order,
  PaymentRecord,
  Product,
  TyreSpecification,
  User,
  WebsiteContent,
} from '../types/index.ts';

export const TYRE_TYPE_TO_PRISMA: Record<TyreSpecification['tyreType'], PrismaTyreType> = {
  Tubeless: PrismaTyreType.TUBELESS,
  'Tube Type': PrismaTyreType.TUBE_TYPE,
  'Run Flat': PrismaTyreType.RUN_FLAT,
  'All-Terrain': PrismaTyreType.ALL_TERRAIN,
  'Highway Terrain': PrismaTyreType.HIGHWAY_TERRAIN,
  'Heavy Duty': PrismaTyreType.HEAVY_DUTY,
};

export const PRISMA_TO_TYRE_TYPE: Record<PrismaTyreType, TyreSpecification['tyreType']> = {
  [PrismaTyreType.TUBELESS]: 'Tubeless',
  [PrismaTyreType.TUBE_TYPE]: 'Tube Type',
  [PrismaTyreType.RUN_FLAT]: 'Run Flat',
  [PrismaTyreType.ALL_TERRAIN]: 'All-Terrain',
  [PrismaTyreType.HIGHWAY_TERRAIN]: 'Highway Terrain',
  [PrismaTyreType.HEAVY_DUTY]: 'Heavy Duty',
};

export const SEASONALITY_TO_PRISMA: Record<TyreSpecification['seasonality'], PrismaSeasonality> = {
  'All-Season': PrismaSeasonality.ALL_SEASON,
  Highway: PrismaSeasonality.HIGHWAY,
  'All-Terrain': PrismaSeasonality.ALL_TERRAIN,
  Commercial: PrismaSeasonality.COMMERCIAL,
};

export const PRISMA_TO_SEASONALITY: Record<PrismaSeasonality, TyreSpecification['seasonality']> = {
  [PrismaSeasonality.ALL_SEASON]: 'All-Season',
  [PrismaSeasonality.HIGHWAY]: 'Highway',
  [PrismaSeasonality.ALL_TERRAIN]: 'All-Terrain',
  [PrismaSeasonality.COMMERCIAL]: 'Commercial',
};

export function mapAddress(a: PrismaAddress): Address {
  return {
    id: a.id,
    label: a.label,
    recipientName: a.recipientName,
    phone: a.phone,
    line1: a.line1,
    city: a.city,
    district: a.district,
    postalCode: a.postalCode,
    isDefault: a.isDefault,
  };
}

export function mapUser(u: PrismaUser & { addresses?: PrismaAddress[] }): User {
  return {
    id: u.id,
    email: u.email,
    fullName: u.fullName,
    phone: u.phone,
    role: u.role,
    vehicleInfo: u.vehicleInfo ?? undefined,
    addresses: (u.addresses ?? []).map(mapAddress),
    createdAt: u.createdAt.toISOString(),
    active: u.active,
  };
}

export function mapBrand(b: PrismaBrand): Brand {
  return {
    id: b.id,
    name: b.name,
    slug: b.slug,
    country: b.country,
    description: b.description,
    visible: b.visible,
    featured: b.featured,
  };
}

export function mapCategory(c: PrismaCategory): Category {
  return {
    id: c.id,
    name: c.name,
    slug: c.slug,
    description: c.description,
    imageUrl: c.imageUrl,
    visible: c.visible,
    displayOrder: c.displayOrder,
  };
}

export type FullPrismaProduct = PrismaProduct & {
  brand: PrismaBrand;
  category: PrismaCategory;
  spec: PrismaProductSpec | null;
  reviews?: PrismaProductReview[];
};

export function mapProduct(p: FullPrismaProduct): Product {
  const spec = p.spec;
  return {
    id: p.id,
    slug: p.slug,
    sku: p.sku,
    name: p.name,
    model: p.model,
    brandId: p.brandId,
    brandName: p.brand.name,
    categoryId: p.categoryId,
    categoryName: p.category.name,
    description: p.description,
    regularPrice: p.regularPrice,
    discountPrice: p.discountPrice ?? undefined,
    stock: p.stock,
    lowStockThreshold: p.lowStockThreshold,
    available: p.available,
    featured: p.featured,
    bestSeller: p.bestSeller,
    images: p.images,
    spec: spec
      ? {
          width: spec.width,
          aspectRatio: spec.aspectRatio,
          rimDiameter: spec.rimDiameter,
          loadIndex: spec.loadIndex,
          speedRating: spec.speedRating,
          tyreType: PRISMA_TO_TYRE_TYPE[spec.tyreType],
          vehicleCompatibility: spec.vehicleCompatibility,
          seasonality: PRISMA_TO_SEASONALITY[spec.seasonality],
          warrantyMonths: spec.warrantyMonths,
        }
      : {
          width: 0,
          aspectRatio: 0,
          rimDiameter: 0,
          loadIndex: '-',
          speedRating: '-',
          tyreType: 'Tubeless',
          vehicleCompatibility: '',
          seasonality: 'All-Season',
          warrantyMonths: 24,
        },
    rating: p.rating,
    reviewCount: p.reviewCount,
    reviews: (p.reviews ?? []).map((r) => ({
      id: r.id,
      authorName: r.authorName,
      rating: r.rating,
      comment: r.comment,
      createdAt: r.createdAt.toISOString(),
    })),
    createdAt: p.createdAt.toISOString(),
    updatedAt: p.updatedAt.toISOString(),
  };
}

export type FullPrismaOrder = PrismaOrder & {
  items: PrismaOrderItem[];
  delivery: PrismaOrderDelivery | null;
  trackingHistory: PrismaTrackingEvent[];
};

export function mapOrder(o: FullPrismaOrder): Order {
  const d = o.delivery;
  return {
    id: o.id,
    orderNumber: o.orderNumber,
    userId: o.userId ?? undefined,
    customer: {
      fullName: o.customerFullName,
      email: o.customerEmail,
      phone: o.customerPhone,
      address: o.customerAddress,
      district: o.customerDistrict,
      city: o.customerCity,
      postalCode: o.customerPostalCode,
      instructions: o.customerInstructions ?? undefined,
    },
    items: o.items.map((i) => ({
      productId: i.productId ?? i.sku,
      sku: i.sku,
      name: i.name,
      brandName: i.brandName,
      sizeLabel: i.sizeLabel,
      imageUrl: i.imageUrl,
      unitPrice: i.unitPrice,
      quantity: i.quantity,
      lineTotal: i.lineTotal,
    })),
    subtotal: o.subtotal,
    discount: o.discount,
    promoCode: o.promoCode ?? undefined,
    deliveryFee: o.deliveryFee,
    total: o.total,
    status: o.status,
    paymentMethod: o.paymentMethod as Order['paymentMethod'],
    paymentStatus: o.paymentStatus,
    paymentReference: o.paymentReference,
    delivery: d
      ? {
          driverId: d.driverId ?? undefined,
          driverName: d.driverName ?? undefined,
          driverPhone: d.driverPhone ?? undefined,
          acceptedByDriver: d.acceptedByDriver,
          estimatedDeliveryDate: d.estimatedDeliveryDate ?? undefined,
          deliveryNotes: d.deliveryNotes ?? undefined,
          gpsEnabled: d.gpsEnabled,
          lastLocation:
            d.lastLat !== null && d.lastLng !== null && d.lastLocationUpdatedAt
              ? {
                  lat: d.lastLat,
                  lng: d.lastLng,
                  accuracy: d.lastAccuracy ?? undefined,
                  updatedAt: d.lastLocationUpdatedAt.toISOString(),
                }
              : undefined,
        }
      : {
          acceptedByDriver: false,
          gpsEnabled: false,
        },
    trackingHistory: [...o.trackingHistory]
      .sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime())
      .map((ev) => ({
        id: ev.id,
        status: ev.status,
        note: ev.note,
        updatedBy: ev.updatedBy,
        timestamp: ev.timestamp.toISOString(),
      })),
    createdAt: o.createdAt.toISOString(),
    updatedAt: o.updatedAt.toISOString(),
  };
}

export function mapPaymentRecord(p: PrismaPaymentRecord): PaymentRecord {
  return {
    id: p.id,
    orderId: p.orderId,
    orderNumber: p.orderNumber,
    customerName: p.customerName,
    amount: p.amount,
    method: p.method as PaymentRecord['method'],
    status: p.status,
    reference: p.reference,
    gatewayMode: p.gatewayMode,
    createdAt: p.createdAt.toISOString(),
    updatedAt: p.updatedAt.toISOString(),
  };
}

export function mapInventoryTransaction(t: PrismaInventoryTransaction): InventoryTransaction {
  return {
    id: t.id,
    productId: t.productId,
    productName: t.productName,
    sku: t.sku,
    delta: t.delta,
    previousStock: t.previousStock,
    newStock: t.newStock,
    reason: t.reason,
    reference: t.reference ?? undefined,
    performedBy: t.performedBy,
    createdAt: t.createdAt.toISOString(),
  };
}

export function mapEnquiry(e: PrismaContactEnquiry): ContactEnquiry {
  return {
    id: e.id,
    name: e.name,
    email: e.email,
    phone: e.phone,
    subject: e.subject,
    message: e.message,
    status: e.status,
    createdAt: e.createdAt.toISOString(),
  };
}

export function mapAuditLog(a: PrismaAuditLog): AuditLog {
  return {
    id: a.id,
    actorId: a.actorId,
    actorName: a.actorName,
    actorRole: a.actorRole,
    action: a.action,
    target: a.target,
    details: a.details,
    timestamp: a.timestamp.toISOString(),
  };
}

export function mapNotification(n: PrismaNotificationItem): NotificationItem {
  return {
    id: n.id,
    audience: n.audience,
    recipientId: n.recipientId ?? undefined,
    channel: n.channel,
    title: n.title,
    message: n.message,
    read: n.read,
    createdAt: n.createdAt.toISOString(),
  };
}

export function mapWebsiteContent(
  s: PrismaStoreSettings & { testimonials: PrismaTestimonial[] }
): WebsiteContent {
  return {
    heroHeadline: s.heroHeadline,
    heroSubheadline: s.heroSubheadline,
    promoBannerText: s.promoBannerText,
    promoBannerActive: s.promoBannerActive,
    aboutIntro: s.aboutIntro,
    aboutHistory: s.aboutHistory,
    aboutMission: s.aboutMission,
    aboutVision: s.aboutVision,
    businessAddress: s.businessAddress,
    businessPhone: s.businessPhone,
    businessEmail: s.businessEmail,
    whatsappNumber: s.whatsappNumber,
    openingHours: s.openingHours,
    locationNote: s.locationNote,
    freeDeliveryThreshold: s.freeDeliveryThreshold,
    enablePayHere: s.enablePayHere,
    enableCod: s.enableCod,
    enableBankTransfer: s.enableBankTransfer,
    bankTransferDetails: s.bankTransferDetails,
    testimonials: s.testimonials.map((t) => ({
      id: t.id,
      authorName: t.authorName,
      role: t.role,
      vehicle: t.vehicle,
      quote: t.quote,
      rating: t.rating,
    })),
  };
}
