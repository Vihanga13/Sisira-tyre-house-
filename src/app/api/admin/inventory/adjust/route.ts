import { z } from 'zod';
import { prisma } from '@/src/server/db';
import { readJsonBody, requireRoleUser } from '@/src/server/nextAuth';
import { createId, handlePrismaError } from '@/src/server/prismaHelpers';
import { mapInventoryTransaction, mapProduct } from '@/src/server/prismaMappers';

const stockAdjustSchema = z.object({
  productId: z.string().trim().min(1),
  delta: z.number().int().refine((n) => n !== 0, 'Adjustment delta cannot be zero'),
  reason: z.enum(['RESTOCK', 'MANUAL_ADJUSTMENT']),
  reference: z.string().trim().max(80).optional(),
});

export async function POST(req: Request) {
  const auth = await requireRoleUser(req, 'ADMIN');
  if ('errorResponse' in auth) return auth.errorResponse;

  try {
    const body = await readJsonBody(req);
    const parsed = stockAdjustSchema.safeParse(body);
    if (!parsed.success) {
      return Response.json(
        { error: parsed.error.issues[0]?.message || 'Invalid stock adjustment.' },
        { status: 400 }
      );
    }

    const product = await prisma.product.findUnique({ where: { id: parsed.data.productId } });
    if (!product) return Response.json({ error: 'Product not found.' }, { status: 404 });

    const newStock = product.stock + parsed.data.delta;
    if (newStock < 0) {
      return Response.json({ error: 'Stock cannot drop below zero.' }, { status: 400 });
    }

    const now = new Date();
    const prev = product.stock;

    const [updatedProduct, txRecord] = await prisma.$transaction([
      prisma.product.update({
        where: { id: product.id },
        data: { stock: newStock, updatedAt: now },
        include: { brand: true, category: true, spec: true },
      }),
      prisma.inventoryTransaction.create({
        data: {
          id: createId('inv'),
          productId: product.id,
          productName: product.name,
          sku: product.sku,
          delta: parsed.data.delta,
          previousStock: prev,
          newStock,
          reason: parsed.data.reason,
          reference: parsed.data.reference || 'Manual Update',
          performedBy: auth.authUser.fullName,
          createdAt: now,
        },
      }),
      prisma.auditLog.create({
        data: {
          id: createId('aud'),
          actorId: auth.authUser.id,
          actorName: auth.authUser.fullName,
          actorRole: 'ADMIN',
          action: 'INVENTORY_ADJUSTED',
          target: product.sku,
          details: `Adjusted stock by ${parsed.data.delta > 0 ? '+' : ''}${parsed.data.delta} (${prev} -> ${newStock}).`,
          timestamp: now,
        },
      }),
    ]);

    return Response.json({
      product: mapProduct(updatedProduct),
      transaction: mapInventoryTransaction(txRecord),
    });
  } catch (err) {
    return handlePrismaError(err, 'Failed to adjust inventory.');
  }
}
