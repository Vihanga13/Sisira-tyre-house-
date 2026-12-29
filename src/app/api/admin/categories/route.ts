import { isSafeHttpUrl } from '@/src/lib/domain';
import { categorySchema, toSlug } from '@/src/server/adminSchemas';
import { prisma } from '@/src/server/db';
import { readJsonBody, requireRoleUser } from '@/src/server/nextAuth';
import { createId, handlePrismaError } from '@/src/server/prismaHelpers';
import { mapCategory } from '@/src/server/prismaMappers';
import { ASSET_IMAGES } from '@/src/server/seedData';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const auth = await requireRoleUser(req, 'ADMIN');
  if ('errorResponse' in auth) return auth.errorResponse;

  try {
    const categories = await prisma.category.findMany({ orderBy: { displayOrder: 'asc' } });
    return Response.json({ categories: categories.map(mapCategory) });
  } catch (err) {
    return handlePrismaError(err, 'Failed to load categories.');
  }
}

export async function POST(req: Request) {
  const auth = await requireRoleUser(req, 'ADMIN');
  if ('errorResponse' in auth) return auth.errorResponse;

  try {
    const body = await readJsonBody(req);
    const parsed = categorySchema.safeParse(body);
    if (!parsed.success) {
      return Response.json(
        { error: parsed.error.issues[0]?.message || 'Invalid category.' },
        { status: 400 }
      );
    }

    const category = await prisma.category.create({
      data: {
        id: createId('cat'),
        slug: toSlug(parsed.data.name),
        name: parsed.data.name,
        description: parsed.data.description,
        imageUrl:
          parsed.data.imageUrl && isSafeHttpUrl(parsed.data.imageUrl)
            ? parsed.data.imageUrl
            : ASSET_IMAGES.car,
        visible: parsed.data.visible,
        displayOrder: parsed.data.displayOrder,
      },
    });
    return Response.json({ category: mapCategory(category) }, { status: 201 });
  } catch (err) {
    return handlePrismaError(err, 'Failed to create category.');
  }
}
