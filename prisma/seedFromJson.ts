import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import {
  GatewayMode,
  InventoryReason,
  NotificationAudience,
  NotificationChannel,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
  PrismaClient,
  Seasonality,
  TyreType,
  UserRole,
  EnquiryStatus,
} from '@prisma/client';
import type { DatabaseState } from '../src/server/seedData';

const prisma = new PrismaClient();

interface EntityReport {
  entity: string;
  sourceCount: number;
  imported: number;
  skipped: number;
  failed: number;
  dbCountAfter: number;
  errors: string[];
}

const TYRE_TYPE_MAP: Record<string, TyreType> = {
  Tubeless: TyreType.TUBELESS,
  'Tube Type': TyreType.TUBE_TYPE,
  'Run Flat': TyreType.RUN_FLAT,
  'All-Terrain': TyreType.ALL_TERRAIN,
  'Highway Terrain': TyreType.HIGHWAY_TERRAIN,
  'Heavy Duty': TyreType.HEAVY_DUTY,
};

const SEASONALITY_MAP: Record<string, Seasonality> = {
  'All-Season': Seasonality.ALL_SEASON,
  Highway: Seasonality.HIGHWAY,
  'All-Terrain': Seasonality.ALL_TERRAIN,
  Commercial: Seasonality.COMMERCIAL,
};

function makeReport(entity: string, sourceCount: number): EntityReport {
  return {
    entity,
    sourceCount,
    imported: 0,
    skipped: 0,
    failed: 0,
    dbCountAfter: 0,
    errors: [],
  };
}

function safeErrorMessage(err: unknown): string {
  if (err instanceof Error) return err.message.split('\n')[0];
  return 'Unknown error';
}

async function main() {
  const storePath = path.resolve(process.cwd(), 'data', 'store.json');
  if (!fs.existsSync(storePath)) {
    throw new Error(`Source file not found at ${storePath}`);
  }

  // Strictly read-only load of data/store.json
  const raw = fs.readFileSync(storePath, 'utf8');
  const data = JSON.parse(raw) as DatabaseState;

  const reports: EntityReport[] = [];

  // 1. StoreSettings (singleton)
  const settingsReport = makeReport('StoreSettings', data.websiteContent ? 1 : 0);
  try {
    const existing = await prisma.storeSettings.findUnique({ where: { id: 'default' } });
    if (existing) {
      settingsReport.skipped += 1;
    } else if (data.websiteContent) {
      const wc = data.websiteContent;
      await prisma.storeSettings.create({
        data: {
          id: 'default',
          staffClaimed: Boolean(data.staffClaimed),
          heroHeadline: wc.heroHeadline,
          heroSubheadline: wc.heroSubheadline,
          promoBannerText: wc.promoBannerText,
          promoBannerActive: Boolean(wc.promoBannerActive),
          aboutIntro: wc.aboutIntro,
          aboutHistory: wc.aboutHistory,
          aboutMission: wc.aboutMission,
          aboutVision: wc.aboutVision,
          businessAddress: wc.businessAddress,
          businessPhone: wc.businessPhone,
          businessEmail: wc.businessEmail,
          whatsappNumber: wc.whatsappNumber,
          openingHours: wc.openingHours,
          locationNote: wc.locationNote,
          freeDeliveryThreshold: wc.freeDeliveryThreshold,
          enablePayHere: Boolean(wc.enablePayHere),
          enableCod: Boolean(wc.enableCod),
          enableBankTransfer: Boolean(wc.enableBankTransfer),
          bankTransferDetails: wc.bankTransferDetails,
        },
      });
      settingsReport.imported += 1;
    }
  } catch (err) {
    settingsReport.failed += 1;
    settingsReport.errors.push(`default: ${safeErrorMessage(err)}`);
  }
  settingsReport.dbCountAfter = await prisma.storeSettings.count();
  reports.push(settingsReport);

  // 2. Testimonials
  const testimonials = data.websiteContent?.testimonials ?? [];
  const testimonialReport = makeReport('Testimonial', testimonials.length);
  for (const t of testimonials) {
    try {
      const existing = await prisma.testimonial.findUnique({ where: { id: t.id } });
      if (existing) {
        testimonialReport.skipped += 1;
        continue;
      }
      await prisma.testimonial.create({
        data: {
          id: t.id,
          settingsId: 'default',
          authorName: t.authorName,
          role: t.role,
          vehicle: t.vehicle,
          quote: t.quote,
          rating: t.rating,
        },
      });
      testimonialReport.imported += 1;
    } catch (err) {
      testimonialReport.failed += 1;
      testimonialReport.errors.push(`${t.id}: ${safeErrorMessage(err)}`);
    }
  }
  testimonialReport.dbCountAfter = await prisma.testimonial.count();
  reports.push(testimonialReport);

  // 3. Users & Addresses
  const userReport = makeReport('User', data.users.length);
  const allAddresses = data.users.flatMap((u) =>
    (u.addresses ?? []).map((addr) => ({ ...addr, userId: u.id }))
  );
  const addrReport = makeReport('Address', allAddresses.length);

  for (const u of data.users) {
    try {
      const existing = await prisma.user.findUnique({ where: { id: u.id } });
      if (existing) {
        userReport.skipped += 1;
      } else {
        await prisma.user.create({
          data: {
            id: u.id,
            email: u.email.toLowerCase(),
            fullName: u.fullName,
            phone: u.phone,
            role: u.role as UserRole,
            vehicleInfo: u.vehicleInfo ?? null,
            passwordHash: u.passwordHash ?? null,
            active: Boolean(u.active),
            createdAt: new Date(u.createdAt),
          },
        });
        userReport.imported += 1;
      }
    } catch (err) {
      userReport.failed += 1;
      userReport.errors.push(`${u.id}: ${safeErrorMessage(err)}`);
    }
  }
  userReport.dbCountAfter = await prisma.user.count();
  reports.push(userReport);

  for (const addr of allAddresses) {
    try {
      const existing = await prisma.address.findUnique({ where: { id: addr.id } });
      if (existing) {
        addrReport.skipped += 1;
        continue;
      }
      await prisma.address.create({
        data: {
          id: addr.id,
          userId: addr.userId,
          label: addr.label,
          recipientName: addr.recipientName,
          phone: addr.phone,
          line1: addr.line1,
          city: addr.city,
          district: addr.district,
          postalCode: addr.postalCode,
          isDefault: Boolean(addr.isDefault),
        },
      });
      addrReport.imported += 1;
    } catch (err) {
      addrReport.failed += 1;
      addrReport.errors.push(`${addr.id}: ${safeErrorMessage(err)}`);
    }
  }
  addrReport.dbCountAfter = await prisma.address.count();
  reports.push(addrReport);

  // 4. Brands
  const brandReport = makeReport('Brand', data.brands.length);
  for (const b of data.brands) {
    try {
      const existing = await prisma.brand.findUnique({ where: { id: b.id } });
      if (existing) {
        brandReport.skipped += 1;
        continue;
      }
      await prisma.brand.create({
        data: {
          id: b.id,
          name: b.name,
          slug: b.slug,
          country: b.country,
          description: b.description,
          visible: Boolean(b.visible),
          featured: Boolean(b.featured),
        },
      });
      brandReport.imported += 1;
    } catch (err) {
      brandReport.failed += 1;
      brandReport.errors.push(`${b.id}: ${safeErrorMessage(err)}`);
    }
  }
  brandReport.dbCountAfter = await prisma.brand.count();
  reports.push(brandReport);

  // 5. Categories
  const categoryReport = makeReport('Category', data.categories.length);
  for (const c of data.categories) {
    try {
      const existing = await prisma.category.findUnique({ where: { id: c.id } });
      if (existing) {
        categoryReport.skipped += 1;
        continue;
      }
      await prisma.category.create({
        data: {
          id: c.id,
          name: c.name,
          slug: c.slug,
          description: c.description,
          imageUrl: c.imageUrl,
          visible: Boolean(c.visible),
          displayOrder: c.displayOrder,
        },
      });
      categoryReport.imported += 1;
    } catch (err) {
      categoryReport.failed += 1;
      categoryReport.errors.push(`${c.id}: ${safeErrorMessage(err)}`);
    }
  }
  categoryReport.dbCountAfter = await prisma.category.count();
  reports.push(categoryReport);

  // 6. Products, ProductSpecs & ProductReviews
  const productReport = makeReport('Product', data.products.length);
  const specReport = makeReport('ProductSpec', data.products.length);
  const allReviews = data.products.flatMap((p) =>
    (p.reviews ?? []).map((r) => ({ ...r, productId: p.id }))
  );
  const reviewReport = makeReport('ProductReview', allReviews.length);

  for (const p of data.products) {
    try {
      const existing = await prisma.product.findUnique({ where: { id: p.id } });
      if (existing) {
        productReport.skipped += 1;
        specReport.skipped += 1;
        continue;
      }
      const mappedTyreType = TYRE_TYPE_MAP[p.spec.tyreType];
      const mappedSeasonality = SEASONALITY_MAP[p.spec.seasonality];
      if (!mappedTyreType || !mappedSeasonality) {
        throw new Error(`Unmapped spec enum for ${p.id}: ${p.spec.tyreType} / ${p.spec.seasonality}`);
      }

      await prisma.product.create({
        data: {
          id: p.id,
          slug: p.slug,
          sku: p.sku,
          name: p.name,
          model: p.model,
          brandId: p.brandId,
          categoryId: p.categoryId,
          description: p.description,
          regularPrice: p.regularPrice,
          discountPrice: p.discountPrice ?? null,
          stock: p.stock,
          lowStockThreshold: p.lowStockThreshold,
          available: Boolean(p.available),
          featured: Boolean(p.featured),
          bestSeller: Boolean(p.bestSeller),
          images: p.images ?? [],
          rating: p.rating,
          reviewCount: p.reviewCount,
          createdAt: new Date(p.createdAt),
          updatedAt: new Date(p.updatedAt),
          spec: {
            create: {
              width: p.spec.width,
              aspectRatio: p.spec.aspectRatio,
              rimDiameter: p.spec.rimDiameter,
              loadIndex: p.spec.loadIndex,
              speedRating: p.spec.speedRating,
              tyreType: mappedTyreType,
              vehicleCompatibility: p.spec.vehicleCompatibility,
              seasonality: mappedSeasonality,
              warrantyMonths: p.spec.warrantyMonths,
            },
          },
        },
      });
      productReport.imported += 1;
      specReport.imported += 1;
    } catch (err) {
      productReport.failed += 1;
      specReport.failed += 1;
      productReport.errors.push(`${p.id}: ${safeErrorMessage(err)}`);
    }
  }
  productReport.dbCountAfter = await prisma.product.count();
  specReport.dbCountAfter = await prisma.productSpec.count();
  reports.push(productReport, specReport);

  for (const r of allReviews) {
    try {
      const existing = await prisma.productReview.findUnique({ where: { id: r.id } });
      if (existing) {
        reviewReport.skipped += 1;
        continue;
      }
      await prisma.productReview.create({
        data: {
          id: r.id,
          productId: r.productId,
          authorName: r.authorName,
          rating: r.rating,
          comment: r.comment,
          createdAt: new Date(r.createdAt),
        },
      });
      reviewReport.imported += 1;
    } catch (err) {
      reviewReport.failed += 1;
      reviewReport.errors.push(`${r.id}: ${safeErrorMessage(err)}`);
    }
  }
  reviewReport.dbCountAfter = await prisma.productReview.count();
  reports.push(reviewReport);

  // 7. Orders, OrderItems, OrderDeliveries & TrackingEvents
  const orderReport = makeReport('Order', data.orders.length);
  const orderItemReport = makeReport(
    'OrderItem',
    data.orders.reduce((s, o) => s + o.items.length, 0)
  );
  const deliveryReport = makeReport('OrderDelivery', data.orders.length);
  const trackingReport = makeReport(
    'TrackingEvent',
    data.orders.reduce((s, o) => s + o.trackingHistory.length, 0)
  );

  for (const o of data.orders) {
    try {
      const existing = await prisma.order.findUnique({ where: { id: o.id } });
      if (existing) {
        orderReport.skipped += 1;
        orderItemReport.skipped += o.items.length;
        deliveryReport.skipped += 1;
        trackingReport.skipped += o.trackingHistory.length;
        continue;
      }

      await prisma.order.create({
        data: {
          id: o.id,
          orderNumber: o.orderNumber,
          userId: o.userId ?? null,
          customerFullName: o.customer.fullName,
          customerEmail: o.customer.email,
          customerPhone: o.customer.phone,
          customerAddress: o.customer.address,
          customerDistrict: o.customer.district,
          customerCity: o.customer.city,
          customerPostalCode: o.customer.postalCode,
          customerInstructions: o.customer.instructions ?? null,
          subtotal: o.subtotal,
          discount: o.discount,
          promoCode: o.promoCode ?? null,
          deliveryFee: o.deliveryFee,
          total: o.total,
          status: o.status as OrderStatus,
          paymentMethod: o.paymentMethod as PaymentMethod,
          paymentStatus: o.paymentStatus as PaymentStatus,
          paymentReference: o.paymentReference,
          createdAt: new Date(o.createdAt),
          updatedAt: new Date(o.updatedAt),
          items: {
            create: o.items.map((item) => ({
              productId: item.productId,
              sku: item.sku,
              name: item.name,
              brandName: item.brandName,
              sizeLabel: item.sizeLabel,
              imageUrl: item.imageUrl,
              unitPrice: item.unitPrice,
              quantity: item.quantity,
              lineTotal: item.lineTotal,
            })),
          },
          delivery: {
            create: {
              driverId: o.delivery.driverId ?? null,
              driverName: o.delivery.driverName ?? null,
              driverPhone: o.delivery.driverPhone ?? null,
              acceptedByDriver: Boolean(o.delivery.acceptedByDriver),
              estimatedDeliveryDate: o.delivery.estimatedDeliveryDate ?? null,
              deliveryNotes: o.delivery.deliveryNotes ?? null,
              gpsEnabled: Boolean(o.delivery.gpsEnabled),
              lastLat: o.delivery.lastLocation?.lat ?? null,
              lastLng: o.delivery.lastLocation?.lng ?? null,
              lastAccuracy: o.delivery.lastLocation?.accuracy ?? null,
              lastLocationUpdatedAt: o.delivery.lastLocation?.updatedAt
                ? new Date(o.delivery.lastLocation.updatedAt)
                : null,
            },
          },
          trackingHistory: {
            create: o.trackingHistory.map((ev) => ({
              id: ev.id,
              status: ev.status as OrderStatus,
              note: ev.note,
              updatedBy: ev.updatedBy,
              timestamp: new Date(ev.timestamp),
            })),
          },
        },
      });

      orderReport.imported += 1;
      orderItemReport.imported += o.items.length;
      deliveryReport.imported += 1;
      trackingReport.imported += o.trackingHistory.length;
    } catch (err) {
      orderReport.failed += 1;
      orderItemReport.failed += o.items.length;
      deliveryReport.failed += 1;
      trackingReport.failed += o.trackingHistory.length;
      orderReport.errors.push(`${o.id}: ${safeErrorMessage(err)}`);
    }
  }
  orderReport.dbCountAfter = await prisma.order.count();
  orderItemReport.dbCountAfter = await prisma.orderItem.count();
  deliveryReport.dbCountAfter = await prisma.orderDelivery.count();
  trackingReport.dbCountAfter = await prisma.trackingEvent.count();
  reports.push(orderReport, orderItemReport, deliveryReport, trackingReport);

  // 8. PaymentRecords
  const paymentReport = makeReport('PaymentRecord', data.payments.length);
  for (const pay of data.payments) {
    try {
      const existing = await prisma.paymentRecord.findUnique({ where: { id: pay.id } });
      if (existing) {
        paymentReport.skipped += 1;
        continue;
      }
      await prisma.paymentRecord.create({
        data: {
          id: pay.id,
          orderId: pay.orderId,
          orderNumber: pay.orderNumber,
          customerName: pay.customerName,
          amount: pay.amount,
          method: pay.method as PaymentMethod,
          status: pay.status as PaymentStatus,
          reference: pay.reference,
          gatewayMode: pay.gatewayMode as GatewayMode,
          provider: pay.method === 'PAYHERE' ? 'PAYHERE' : null,
          createdAt: new Date(pay.createdAt),
          updatedAt: new Date(pay.updatedAt),
        },
      });
      paymentReport.imported += 1;
    } catch (err) {
      paymentReport.failed += 1;
      paymentReport.errors.push(`${pay.id}: ${safeErrorMessage(err)}`);
    }
  }
  paymentReport.dbCountAfter = await prisma.paymentRecord.count();
  reports.push(paymentReport);

  // 9. InventoryTransactions
  const invReport = makeReport('InventoryTransaction', data.inventoryTransactions.length);
  for (const tx of data.inventoryTransactions) {
    try {
      const existing = await prisma.inventoryTransaction.findUnique({ where: { id: tx.id } });
      if (existing) {
        invReport.skipped += 1;
        continue;
      }
      await prisma.inventoryTransaction.create({
        data: {
          id: tx.id,
          productId: tx.productId,
          productName: tx.productName,
          sku: tx.sku,
          delta: tx.delta,
          previousStock: tx.previousStock,
          newStock: tx.newStock,
          reason: tx.reason as InventoryReason,
          reference: tx.reference ?? null,
          performedBy: tx.performedBy,
          createdAt: new Date(tx.createdAt),
        },
      });
      invReport.imported += 1;
    } catch (err) {
      invReport.failed += 1;
      invReport.errors.push(`${tx.id}: ${safeErrorMessage(err)}`);
    }
  }
  invReport.dbCountAfter = await prisma.inventoryTransaction.count();
  reports.push(invReport);

  // 10. ContactEnquiries
  const enquiryReport = makeReport('ContactEnquiry', data.enquiries.length);
  for (const enq of data.enquiries) {
    try {
      const existing = await prisma.contactEnquiry.findUnique({ where: { id: enq.id } });
      if (existing) {
        enquiryReport.skipped += 1;
        continue;
      }
      await prisma.contactEnquiry.create({
        data: {
          id: enq.id,
          name: enq.name,
          email: enq.email,
          phone: enq.phone,
          subject: enq.subject,
          message: enq.message,
          status: enq.status as EnquiryStatus,
          createdAt: new Date(enq.createdAt),
        },
      });
      enquiryReport.imported += 1;
    } catch (err) {
      enquiryReport.failed += 1;
      enquiryReport.errors.push(`${enq.id}: ${safeErrorMessage(err)}`);
    }
  }
  enquiryReport.dbCountAfter = await prisma.contactEnquiry.count();
  reports.push(enquiryReport);

  // 11. AuditLogs
  const auditReport = makeReport('AuditLog', data.auditLogs.length);
  for (const log of data.auditLogs) {
    try {
      const existing = await prisma.auditLog.findUnique({ where: { id: log.id } });
      if (existing) {
        auditReport.skipped += 1;
        continue;
      }
      await prisma.auditLog.create({
        data: {
          id: log.id,
          actorId: log.actorId,
          actorName: log.actorName,
          actorRole: log.actorRole as UserRole,
          action: log.action,
          target: log.target,
          details: log.details,
          timestamp: new Date(log.timestamp),
        },
      });
      auditReport.imported += 1;
    } catch (err) {
      auditReport.failed += 1;
      auditReport.errors.push(`${log.id}: ${safeErrorMessage(err)}`);
    }
  }
  auditReport.dbCountAfter = await prisma.auditLog.count();
  reports.push(auditReport);

  // 12. NotificationItems
  const notifReport = makeReport('NotificationItem', data.notifications.length);
  for (const n of data.notifications) {
    try {
      const existing = await prisma.notificationItem.findUnique({ where: { id: n.id } });
      if (existing) {
        notifReport.skipped += 1;
        continue;
      }
      await prisma.notificationItem.create({
        data: {
          id: n.id,
          audience: n.audience as NotificationAudience,
          recipientId: n.recipientId ?? null,
          channel: n.channel as NotificationChannel,
          title: n.title,
          message: n.message,
          read: Boolean(n.read),
          createdAt: new Date(n.createdAt),
        },
      });
      notifReport.imported += 1;
    } catch (err) {
      notifReport.failed += 1;
      notifReport.errors.push(`${n.id}: ${safeErrorMessage(err)}`);
    }
  }
  notifReport.dbCountAfter = await prisma.notificationItem.count();
  reports.push(notifReport);

  // Relationship integrity verification
  const productsWithoutSpec = await prisma.product.count({ where: { spec: null } });
  const ordersWithoutDelivery = await prisma.order.count({ where: { delivery: null } });
  const ordersWithoutItems = await prisma.order.count({ where: { items: { none: {} } } });

  console.log('\n=== SISIRA TYRE HOUSE — JSON TO POSTGRESQL MIGRATION REPORT ===\n');
  console.table(
    reports.map((r) => ({
      Entity: r.entity,
      Source: r.sourceCount,
      Imported: r.imported,
      Skipped: r.skipped,
      Failed: r.failed,
      DB_Total: r.dbCountAfter,
    }))
  );

  const totalFailed = reports.reduce((s, r) => s + r.failed, 0);
  const allErrors = reports.flatMap((r) => r.errors.map((e) => `[${r.entity}] ${e}`));
  if (allErrors.length > 0) {
    console.error('\nErrors encountered:');
    for (const err of allErrors) console.error(' -', err);
  }

  console.log('\nRelationship Integrity Checks:');
  console.log(` - Products missing ProductSpec: ${productsWithoutSpec}`);
  console.log(` - Orders missing OrderDelivery: ${ordersWithoutDelivery}`);
  console.log(` - Orders missing OrderItems: ${ordersWithoutItems}`);

  const countMismatch = reports.some((r) => r.dbCountAfter < r.sourceCount);
  if (totalFailed > 0 || countMismatch || productsWithoutSpec > 0 || ordersWithoutDelivery > 0 || ordersWithoutItems > 0) {
    throw new Error('Migration validation failed. Inspect errors and counts above.');
  }

  console.log('\nMigration verification PASSED. data/store.json was not modified.');
}

main()
  .catch((err) => {
    console.error('Migration failed:', err instanceof Error ? err.message : err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
