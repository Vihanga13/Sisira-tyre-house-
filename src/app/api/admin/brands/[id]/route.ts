import { brandSchema, toSlug } from '@/src/server/adminSchemas';
import { prisma } from '@/src/server/db';
import { readJsonBody, requireRoleUser } from '@/src/server/nextAuth';
import { handlePrismaError } from '@/src/server/prismaHelpers';
import { mapBrand } from '@/src/server/prismaMappers';

export async function PUT(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireRoleUser(req, 'ADMIN');
  if ('errorResponse' in auth) return auth.errorResponse;

  try {
    const { id } = await context.params;
    const body = await readJsonBody(req);
    const parsed = brandSchema.safeParse(body);
    if (!parsed.success) {
      return Response.json({ error: 'Invalid brand details.' }, { status: 400 });
    }

    const brand = await prisma.brand.update({
      where: { id },
      data: {
        ...parsed.data,
        slug: toSlug(parsed.data.name),
      },
    });
    return Response.json({ brand: mapBrand(brand) });
  } catch (err) {
    return handlePrismaError(err, 'Failed to update brand.');
  }
}

export async function DELETE(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireRoleUser(req, 'ADMIN');
  if ('errorResponse' in auth) return auth.errorResponse;

  try {
    const { id } = await context.params;
    await prisma.brand.delete({ where: { id } });
    return Response.json({ deleted: true });
  } catch (err) {
    return handlePrismaError(err, 'Failed to delete brand.');
  }
}
