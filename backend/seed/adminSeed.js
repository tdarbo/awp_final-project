import { User } from '../models/index.js';
import { checkPassword, hashPassword } from '../utils/password.js';

// Creates or updates the administrator account: the .env is the source of truth.
export default async function seedAdmin() {
  const { ADMIN_USERNAME, ADMIN_PASSWORD, ADMIN_DISPLAY_NAME } = process.env;
  if (!ADMIN_USERNAME || !ADMIN_PASSWORD) {
    throw new Error('ADMIN_USERNAME and ADMIN_PASSWORD must be set in .env');
  }
  const username = ADMIN_USERNAME.trim().toLowerCase();
  const displayName = ADMIN_DISPLAY_NAME || 'Administrator';

  const admin = await User.scope('withPassword').findOne({ where: { username } });
  if (!admin) {
    await User.create({
      username,
      displayName,
      passwordHash: await hashPassword(ADMIN_PASSWORD),
      role: 'admin',
      color: '#6f42c1',
    });
    console.log(`Admin account "${username}" created`);
    return;
  }

  let changed = false;
  if (!(await checkPassword(ADMIN_PASSWORD, admin.passwordHash))) {
    admin.passwordHash = await hashPassword(ADMIN_PASSWORD);
    changed = true;
  }
  if (admin.displayName !== displayName) {
    admin.displayName = displayName;
    changed = true;
  }
  if (admin.role !== 'admin' || !admin.isActive) {
    admin.role = 'admin';
    admin.isActive = true;
    changed = true;
  }
  if (changed) {
    await admin.save();
    console.log(`Admin account "${username}" updated from .env`);
  }
}
