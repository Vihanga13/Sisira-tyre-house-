import { isDemoLoginEnabled } from '@/src/server/auth';
import { prisma } from '@/src/server/db';
import {
  handlePrismaError,
  hasConfiguredAdminPasscode,
} from '@/src/server/prismaHelpers';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const envConfigured = hasConfiguredAdminPasscode();
    const bootstrapAllowed =
      !envConfigured &&
      (process.env.NODE_ENV !== 'production' || process.env.ENABLE_STAFF_BOOTSTRAP === 'true');
    const settings = await prisma.storeSettings.findUnique({
      where: { id: 'default' },
      select: { staffClaimed: true },
    });
    const staffSetupRequired = bootstrapAllowed ? !(settings?.staffClaimed ?? false) : false;

    return Response.json({
      staffSetupRequired,
      envAdminPasscodeConfigured: envConfigured,
      demoLoginEnabled: isDemoLoginEnabled(),
    });
  } catch (err) {
    return handlePrismaError(err, 'Failed to load authentication status.');
  }
}
