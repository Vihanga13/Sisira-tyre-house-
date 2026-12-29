import { z } from 'zod';
import { readJsonBody, requireRoleUser } from '@/src/server/nextAuth';
import { appendAuditLog, createId, loadStore, saveStore } from '@/src/server/store';

const stockAdjustSchema = z.object({
  productId: z.string().trim().min(1),
  delta: z.number().int().refine((n) => n !== 0, 'Adjustment delta cannot be zero'),
  reason: z.enum(['RESTOCK', 'MANUAL_ADJUSTMENT']),
  reference: z.string().trim().max(80).optional(),
});

export async function POST(req: Request) {
  const auth = requireRoleUser(req, 'ADMIN');
  if ('errorResponse' in auth) return auth.errorResponse;

  const body = await readJsonBody(req);
  const parsed = stockAdjustSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      { error: parsed.error.issues[0]?.message || 'Invalid stock adjustment.' },
      { status: 400 }
    );
  }
  const store = loadStore();
  const product = store.products.find((p) => p.id === parsed.data.productId);
  if (!product) return Response.json({ error: 'Product not found.' }, { status: 404 });

  const newStock = product.stock + parsed.data.delta;
  if (newStock < 0) {
    return Response.json({ error: 'Stock cannot drop below zero.' }, { status: 400 });
  }

  const prev = product.stock;
  product.stock = newStock;
  product.updatedAt = new Date().toISOString();

  const tx = {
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
    createdAt: product.updatedAt,
  };
  store.inventoryTransactions.unshift(tx);
  appendAuditLog(store, {
    actorId: auth.authUser.id,
    actorName: auth.authUser.fullName,
    actorRole: 'ADMIN',
    action: 'INVENTORY_ADJUSTED',
    target: product.sku,
    details: `Adjusted stock by ${parsed.data.delta > 0 ? '+' : ''}${parsed.data.delta} (${prev} -> ${newStock}).`,
  });
  saveStore(store);

  return Response.json({ product, transaction: tx });
}
