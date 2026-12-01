const bcrypt = require('bcryptjs');
const cfg = require('../config');
const Company = require('../models/Company.model');
const User = require('../models/User.model');

async function seedAdmin() {
  // Ensure a default company exists (for regular admins/guards)
  let company = await Company.findOne({ name: cfg.SEED_COMPANY_NAME || 'Default Company' });
  if (!company) {
    company = await Company.create({
      name: cfg.SEED_COMPANY_NAME || 'Default Company',
      active: true,
    });
    console.log(`Company created: "${company.name}"`);
  }

  // The existing admin user becomes the Super Admin (not tied to any single company)
  const existingAdmin = await User.findOne({ username: cfg.ADMIN_USER });
  if (existingAdmin) {
    existingAdmin.role = 'admin';
    existingAdmin.companyId = null;
    existingAdmin.isSuperAdmin = true;
    if (cfg.ADMIN_PASS) {
      existingAdmin.passwordHash = bcrypt.hashSync(cfg.ADMIN_PASS, 10);
    }
    await existingAdmin.save();
    console.log(`Super Admin configured: username "${cfg.ADMIN_USER}" (isSuperAdmin: true, companyId: null)`);
    return;
  }

  // Fallback: create the super admin from scratch if none exists
  const created = await User.create({
    username: cfg.ADMIN_USER,
    passwordHash: bcrypt.hashSync(cfg.ADMIN_PASS, 10),
    role: 'admin',
    companyId: null,
    isSuperAdmin: true,
  });
  console.log(`Super Admin created: username "${cfg.ADMIN_USER}" (isSuperAdmin: true)`);
}

module.exports = { seedAdmin };

