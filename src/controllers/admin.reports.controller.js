const Attendance = require('../models/Attendance.model');
const Guard = require('../models/Guard.model');
const Alert = require('../models/Alert.model');
const Location = require('../models/Location.model');
const monitor = require('../services/monitor.service');
const hourly = require('../services/hourly.service');
const { attView } = require('./admin.sites.controller');
const { localDate } = require('../utils/date');

async function companyGuardQuery(req) {
  if (req.user.isSuperAdmin) return {};
  const guards = await Guard.find({ companyId: req.user.companyId }).select('_id');
  return { guardId: { $in: guards.map((g) => g._id) } };
}

async function companyGuardIds(req) {
  if (req.user.isSuperAdmin) {
    const guards = await Guard.find().select('_id');
    return guards.map((g) => g._id);
  }
  const guards = await Guard.find({ companyId: req.user.companyId }).select('_id');
  return guards.map((g) => g._id);
}

async function live(req, res) {
  const q = { checkOutAt: null, ...(await companyGuardQuery(req)) };
  const open = await Attendance.find(q);
  const out = [];
  for (const a of open) {
    const g = await Guard.findById(a.guardId);
    out.push({
      attendanceId: a.id, guardId: a.guardId.toString(), name: g && g.name,
      siteId: a.siteId.toString(), zone: a.zone, signal: a.signal,
      checkInAt: a.checkInAt, lastSeenAt: a.lastSeenAt,
      location: a.lastLocation, outsideSeconds: a.outsideSeconds,
      hourly: hourly.hourlyStatus(a),
      hourlyUploaded: (a.hourlyPhotos || []).length,
    });
  }
  res.json(out);
}

async function dashboard(req, res) {
  const ids = await companyGuardIds(req);
  const companyGuards = await Guard.find(req.user.isSuperAdmin ? {} : { companyId: req.user.companyId });
  const activeGuards = companyGuards.filter((g) => g.active);
  const open = await Attendance.find({ checkOutAt: null, ...(await companyGuardQuery(req)) });
  const today = localDate();
  const todayQuery = { date: today, ...(await companyGuardQuery(req)) };
  const todayRows = await Attendance.find(todayQuery).select('guardId');
  const checkedSet = new Set(todayRows.map((a) => a.guardId.toString()));
  const unack = await Alert.countDocuments({ acknowledged: false, ...(await companyGuardQuery(req)) });
  let notChecked = 0;
  for (const g of activeGuards) {
    if (!checkedSet.has(g._id.toString())) notChecked += 1;
  }
  res.json({
    guardsTotal: activeGuards.length,
    onDuty: open.length,
    outsideNow: open.filter((a) => a.zone === 'outside').length,
    signalLost: open.filter((a) => a.signal === 'lost').length,
    checkedInToday: checkedSet.size,
    notCheckedInToday: notChecked,
    unacknowledgedAlerts: unack,
  });
}

async function listAttendance(req, res) {
  const { guardId, from, to } = req.query;
  const limit = Math.min(Number(req.query.limit) || 100, 500);
  const ids = await companyGuardIds(req);
  const q = { ...(await companyGuardQuery(req)) };
  if (guardId) {
    if (!req.user.isSuperAdmin && !ids.some((id) => id.toString() === guardId))
      return res.status(403).json({ error: 'guard not in your company' });
    q.guardId = guardId;
  }
  if (from || to) {
    q.date = {};
    if (from) q.date.$gte = from;
    if (to) q.date.$lte = to;
  }
  const rows = await Attendance.find(q).sort({ checkInAt: -1 }).limit(limit);
  const out = [];
  for (const a of rows) {
    const g = await Guard.findById(a.guardId).select('name');
    out.push({ ...attView(a), guardName: g && g.name });
  }
  res.json(out);
}

async function getAttendance(req, res) {
  const q = { _id: req.params.id, ...(await companyGuardQuery(req)) };
  const a = await Attendance.findOne(q);
  if (!a) return res.status(404).json({ error: 'attendance not found' });
  res.json(attView(a));
}

async function trail(req, res) {
  const q = { _id: req.params.id, ...(await companyGuardQuery(req)) };
  const attendance = await Attendance.findOne(q);
  if (!attendance) return res.status(404).json({ error: 'attendance not found' });
  const rows = await Location.find({ attendanceId: req.params.id })
    .sort({ time: 1 })
    .limit(1000);
  res.json(rows.map((r) => r.toJSON()));
}

async function closeAttendance(req, res) {
  const q = { _id: req.params.id, ...(await companyGuardQuery(req)) };
  const a = await Attendance.findOne(q);
  if (!a) return res.status(404).json({ error: 'attendance not found' });
  if (a.checkOutAt) return res.status(409).json({ error: 'already closed' });
  await monitor.closeAttendance(a, { by: `admin:${req.user.username}` });
  res.json(attView(a));
}

async function listAlerts(req, res) {
  const { guardId, type, unacknowledged } = req.query;
  const limit = Math.min(Number(req.query.limit) || 100, 500);
  const ids = await companyGuardIds(req);
  const q = { ...(await companyGuardQuery(req)) };
  if (guardId) {
    if (!req.user.isSuperAdmin && !ids.some((id) => id.toString() === guardId))
      return res.status(403).json({ error: 'guard not in your company' });
    q.guardId = guardId;
  }
  if (type) q.type = type;
  if (unacknowledged === '1') q.acknowledged = false;
  const rows = await Alert.find(q).sort({ time: -1 }).limit(limit);
  res.json(rows.map((r) => r.toJSON()));
}

async function ackAlert(req, res) {
  const q = { _id: req.params.id, ...(await companyGuardQuery(req)) };
  const a = await Alert.findOne(q);
  if (!a) return res.status(404).json({ error: 'alert not found' });
  a.acknowledged = true;
  a.acknowledgedBy = req.user.username;
  a.acknowledgedAt = new Date().toISOString();
  await a.save();
  res.json(a.toJSON());
}

module.exports = {
  live, dashboard, listAttendance, getAttendance, trail,
  closeAttendance, listAlerts, ackAlert,
};
