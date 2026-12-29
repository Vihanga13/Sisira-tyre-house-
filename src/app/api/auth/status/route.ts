import {
  hasConfiguredAdminPasscode,
  isStaffSetupRequired,
  loadStore,
} from '@/src/server/store';

export const dynamic = 'force-dynamic';

export async function GET() {
  const store = loadStore();
  const envConfigured = hasConfiguredAdminPasscode();
  return Response.json({
    staffSetupRequired: isStaffSetupRequired(store),
    envAdminPasscodeConfigured: envConfigured,
    demoLoginEnabled: !envConfigured,
    staffAccounts: {
      customerEmail: 'tharindu@example.com',
      adminEmail: 'admin@sisiratyre.example',
      deliveryEmail: 'delivery@sisiratyre.example',
    },
  });
}
