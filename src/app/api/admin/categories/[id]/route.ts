import { isSafeHttpUrl } from '@/src/lib/domain';
import { categorySchema, toSlug } from '@/src/server/adminSchemas';
import { prisma } from '@/src/server/db';
import { readJsonBody, requireRoleUser } from '@/src/server/nextAuth';
import { handlePrismaError } from '@/src/server/prismaHelpers';
import { mapCategory } from '@/src/server/prismaMappers';

export async function PUT(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireRoleUser(req, 'ADMIN');
  if ('errorResponse' in auth) return auth.errorResponse;

  try {
    const { id } = await context.params;
    const body = await readJsonBody(req);
    const parsed = categorySchema.safeParse(body);
    if (!parsed.success) {
      return Response.json({ error: 'Invalid category details.' }, { status: 400 });
    }

    const existing = await prisma.category.findUnique({ where: { id } });
    if (!existing) return Response.json({ error: 'Category not found.' }, { status: 404 });

    const category = await prisma.category.update({
      where: { id },
      data: {
        name: parsed.data.name,
        slug: toSlug(parsed.data.name),
        description: parsed.data.description,
        visible: parsed.data.visible,
        displayOrder: parsed.data.displayOrder,
        imageUrl:
          parsed.data.imageUrl && isSafeHttpUrl(parsed.data.imageUrl)
            ? parsed.data.imageUrl
            : existing.imageUrl,
      },
    });
    return Response.json({ category: mapCategory(category) });
  } catch (err) {
    return handlePrismaError(err, 'Failed to update category.');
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
    await prisma.category.delete({ where: { id } });
    return Response.json({ deleted: true });
  } catch (err) {
    return handlePrismaError(err, 'Failed to delete category.');
  }
}
