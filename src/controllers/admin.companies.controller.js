const bcrypt = require('bcryptjs');
const Company = require('../models/Company.model');
const User = require('../models/User.model');

async function listCompanies(req, res) {
  const query = req.user.isSuperAdmin ? {} : { _id: req.user.companyId };
  const companies = await Company.find(query).sort({ createdAt: -1 });

  const companyIds = companies.map((c) => c._id);
  const admins = await User.find({
    companyId: { $in: companyIds },
    role: 'admin',
  }).sort({ createdAt: 1 });
  const adminByCompany = new Map();
  for (const admin of admins) {
    if (!adminByCompany.has(admin.companyId.toString())) {
      adminByCompany.set(admin.companyId.toString(), admin.username);
    }
  }

  res.json(
    companies.map((c) => {
      const json = c.toJSON();
      const adminName = adminByCompany.get(c._id.toString());
      return {
        ...json,
        hasAdmin: !!adminName,
        adminName: adminName || null,
      };
    })
  );
}

async function createCompany(req, res) {
  const { name } = req.body || {};
  if (typeof name !== 'string' || !name.trim())
    return res.status(400).json({ error: 'company name required' });
  const existing = await Company.findOne({ name: name.trim() });
  if (existing) return res.status(409).json({ error: 'company name already taken' });
  const company = await Company.create({ name: name.trim(), active: true });
  res.status(201).json(company.toJSON());
}

async function createCompanyAdmin(req, res) {
  const { username, password, companyId } = req.body || {};
  if (typeof username !== 'string' || !username.trim())
    return res.status(400).json({ error: 'username required' });
  if (typeof password !== 'string' || password.length < 6)
    return res.status(400).json({ error: 'password must be at least 6 characters' });

  const userName = username.trim().toLowerCase();
  if (await User.exists({ username: userName }))
    return res.status(409).json({ error: 'username already taken' });

  let targetCompanyId = req.user.companyId;
  if (req.user.isSuperAdmin && companyId) {
    const targetCompany = await Company.findById(companyId);
    if (!targetCompany) return res.status(400).json({ error: 'invalid companyId' });
    targetCompanyId = companyId;
  } else if (!req.user.companyId && !req.user.isSuperAdmin) {
    return res.status(403).json({ error: 'admin has no company assigned' });
  }

  const user = await User.create({
    username: userName,
    passwordHash: bcrypt.hashSync(password, 10),
    role: 'admin',
    companyId: targetCompanyId,
  });
  res.status(201).json({
    id: user.id,
    username: user.username,
    role: user.role,
    companyId: user.companyId,
  });
}

module.exports = { listCompanies, createCompany, createCompanyAdmin };
