const bcrypt = require('bcryptjs');
const path = require('path');
const Site = require('../models/Site.model');
const Guard = require('../models/Guard.model');
const User = require('../models/User.model');
const Attendance = require('../models/Attendance.model');
const Alert = require('../models/Alert.model');
const Location = require('../models/Location.model');
const monitor = require('../services/monitor.service');
const hourly = require('../services/hourly.service');
const { uploader, checkImage, removeFile } = require('../uploads/uploader');
const { UPLOADS } = require('../uploads/folders');
const { fileUrl } = require('../utils/fileUrl');
const { validCoord } = require('../utils/coords');
const { toMinutes, localDate } = require('../utils/date');

const guardView = (g) => ({ ...g.toJSON(), profilePhotoUrl: fileUrl('profiles', g.profilePhoto) });
const attView = (a) => {
  const j = a.toJSON ? a.toJSON() : a;
  const base = {
    ...j,
    checkInPhotoUrl: fileUrl('attendance', j.checkInPhoto),
    checkOutPhotoUrl: fileUrl('attendance', j.checkOutPhoto),
  };
  try {
    return hourly.withHourlyPhotos(base);
  } catch {
    return base;
  }
};

function validShift(shift) {
  if (shift == null) return true;
  return toMinutes(shift.start) != null && (shift.end == null || toMinutes(shift.end) != null);
}

function readSite(b, partial = false) {
  const out = {};
  if (!partial || b.name !== undefined) {
    if (typeof b.name !== 'string' || !b.name.trim()) return { error: 'name required' };
    out.name = b.name.trim();
  }
  if (!partial || b.lat !== undefined || b.lng !== undefined) {
    if (!validCoord(b.lat, b.lng)) return { error: 'lat and lng must be valid numbers' };
    out.lat = b.lat;
    out.lng = b.lng;
  }
  if (!partial || b.radiusMeters !== undefined) {
    if (!(b.radiusMeters >= 10 && b.radiusMeters <= 10000))
      return { error: 'radiusMeters must be between 10 and 10000' };
    out.radiusMeters = b.radiusMeters;
  }
  if (b.address !== undefined) out.address = String(b.address);
  return { value: out };
}

// ---------- sites ----------
async function createSite(req, res) {
  const r = readSite(req.body || {});
  if (r.error) return res.status(400).json({ error: r.error });
  const siteData = { ...r.value };
  if (!req.user.isSuperAdmin) {
    siteData.companyId = req.user.companyId;
  } else if (req.body.companyId !== undefined) {
    siteData.companyId = req.body.companyId;
  }
  const site = await Site.create(siteData);
  res.status(201).json(site.toJSON());
}

async function listSites(req, res) {
  const query = req.user.isSuperAdmin ? {} : { companyId: req.user.companyId };
  res.json((await Site.find(query).sort({ createdAt: -1 })).map((s) => s.toJSON()));
}

async function updateSite(req, res) {
  const query = req.user.isSuperAdmin ? { _id: req.params.id } : { _id: req.params.id, companyId: req.user.companyId };
  const site = await Site.findOne(query);
  if (!site) return res.status(404).json({ error: 'site not found' });
  const r = readSite(req.body || {}, true);
  if (r.error) return res.status(400).json({ error: r.error });
  if (req.user.isSuperAdmin && req.body.companyId !== undefined) {
    site.companyId = req.body.companyId;
  }
  Object.assign(site, r.value);
  await site.save();
  res.json(site.toJSON());
}

async function deleteSite(req, res) {
  const guardQuery = req.user.isSuperAdmin
    ? { siteId: req.params.id, active: true }
    : { siteId: req.params.id, active: true, companyId: req.user.companyId };
  if (await Guard.exists(guardQuery))
    return res.status(409).json({ error: 'site still has active guards assigned' });
  const siteQuery = req.user.isSuperAdmin ? { _id: req.params.id } : { _id: req.params.id, companyId: req.user.companyId };
  const site = await Site.findOneAndDelete(siteQuery);
  if (!site) return res.status(404).json({ error: 'site not found' });
  res.json({ ok: true });
}

module.exports = {
  guardView, attView, validShift, readSite,
  createSite, listSites, updateSite, deleteSite,
  uploadAvatar: uploader('profiles'),
};
