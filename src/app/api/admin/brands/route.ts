import { brandSchema, toSlug } from '@/src/server/adminSchemas';
import { prisma } from '@/src/server/db';
import { readJsonBody, requireRoleUser } from '@/src/server/nextAuth';
import { createId, handlePrismaError } from '@/src/server/prismaHelpers';
import { mapBrand } from '@/src/server/prismaMappers';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const auth = await requireRoleUser(req, 'ADMIN');
  if ('errorResponse' in auth) return auth.errorResponse;

  try {
    const brands = await prisma.brand.findMany();
    return Response.json({ brands: brands.map(mapBrand) });
  } catch (err) {
    return handlePrismaError(err, 'Failed to load brands.');
  }
}

export async function POST(req: Request) {
  const auth = await requireRoleUser(req, 'ADMIN');
  if ('errorResponse' in auth) return auth.errorResponse;

  try {
    const body = await readJsonBody(req);
    const parsed = brandSchema.safeParse(body);
    if (!parsed.success) {
      return Response.json(
        { error: parsed.error.issues[0]?.message || 'Invalid brand.' },
        { status: 400 }
      );
    }

    const [brand] = await prisma.$transaction([
      prisma.brand.create({
        data: {
          id: createId('brand'),
          slug: toSlug(parsed.data.name),
          ...parsed.data,
        },
      }),
      prisma.auditLog.create({
        data: {
          id: createId('aud'),
          actorId: auth.authUser.id,
          actorName: auth.authUser.fullName,
          actorRole: 'ADMIN',
          action: 'BRAND_CREATED',
          target: parsed.data.name,
          details: `Created brand ${parsed.data.name}.`,
        },
      }),
    ]);

    return Response.json({ brand: mapBrand(brand) }, { status: 201 });
  } catch (err) {
    return handlePrismaError(err, 'Failed to create brand.');
  }
}
