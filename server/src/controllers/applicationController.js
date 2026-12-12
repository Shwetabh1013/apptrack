const { Application, STATUSES } = require('../models/Application');
const ApiError = require('../utils/ApiError');

// Only these fields may be set by a client. Anything else in the body
// (_id, createdAt, ...) is ignored, which prevents mass-assignment.
const EDITABLE_FIELDS = ['company', 'role', 'status', 'jobType', 'location', 'jobUrl', 'appliedDate', 'followUpDate', 'notes'];

function pickEditable(body) {
  const out = {};
  for (const key of EDITABLE_FIELDS) {
    if (body[key] !== undefined) out[key] = body[key];
  }
  return out;
}

// User input goes into a regular expression for search, so escape it.
// Without this, a search like "(a+)+$" could be used to slow the DB down,
// and characters like "." or "+" would not match literally.
function escapeRegex(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

const SORTS = {
  newest: { appliedDate: -1, _id: -1 },
  oldest: { appliedDate: 1, _id: 1 },
  company: { company: 1, _id: 1 },
  followUp: { followUpDate: 1, _id: 1 },
};

// Throws 409 if the same company + role is already tracked
// (case-insensitive), so users don't log one application twice.
async function assertNotDuplicate(company, role, excludeId) {
  const filter = {
    company: new RegExp(`^${escapeRegex(company.trim())}$`, 'i'),
    role: new RegExp(`^${escapeRegex(role.trim())}$`, 'i'),
  };
  if (excludeId) filter._id = { $ne: excludeId };
  const existing = await Application.findOne(filter).select('_id');
  if (existing) {
    throw new ApiError(409, `An application for "${role}" at "${company}" already exists`);
  }
}

// GET /api/applications
async function listApplications(req, res) {
  const { status, search, sort = 'newest' } = req.query;
  const page = Number(req.query.page) || 1;
  const limit = Number(req.query.limit) || 20;

  const filter = {};
  if (status) filter.status = status;
  if (search && search.trim()) {
    const rx = new RegExp(escapeRegex(search.trim()), 'i');
    filter.$or = [{ company: rx }, { role: rx }, { location: rx }];
  }

  // Run the page query and the total count in parallel.
  const [items, total] = await Promise.all([
    Application.find(filter).sort(SORTS[sort]).skip((page - 1) * limit).limit(limit),
    Application.countDocuments(filter),
  ]);

  res.json({
    success: true,
    data: items,
    meta: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
  });
}

// GET /api/applications/stats
async function getStats(req, res) {
  // One aggregation groups every application by status.
  const grouped = await Application.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]);

  // Start every status at 0 so the client always gets the full set.
  const byStatus = Object.fromEntries(STATUSES.map((s) => [s, 0]));
  for (const g of grouped) byStatus[g._id] = g.count;

  const total = Object.values(byStatus).reduce((a, b) => a + b, 0);
  const now = new Date();
  const followUpsDue = await Application.countDocuments({
    followUpDate: { $ne: null, $lte: now },
    status: { $nin: ['Offer', 'Rejected'] }, // closed applications need no follow-up
  });

  // Share of submitted applications (not wishlist) that got past the first stage.
  const submitted = total - byStatus.Wishlist;
  const progressed = byStatus.OA + byStatus.Interview + byStatus.Offer;
  const responseRate = submitted > 0 ? Math.round((progressed / submitted) * 100) : 0;

  res.json({ success: true, data: { total, byStatus, followUpsDue, responseRate } });
}

// GET /api/applications/:id
async function getApplication(req, res) {
  const app = await Application.findById(req.params.id);
  if (!app) throw new ApiError(404, 'Application not found');
  res.json({ success: true, data: app });
}

// POST /api/applications
async function createApplication(req, res) {
  const fields = pickEditable(req.body);
  await assertNotDuplicate(fields.company, fields.role);
  const app = await Application.create(fields);
  res.status(201).json({ success: true, data: app });
}

// PATCH /api/applications/:id
async function updateApplication(req, res) {
  const app = await Application.findById(req.params.id);
  if (!app) throw new ApiError(404, 'Application not found');

  const fields = pickEditable(req.body);
  if (fields.company !== undefined || fields.role !== undefined) {
    await assertNotDuplicate(fields.company ?? app.company, fields.role ?? app.role, app._id);
  }

  // Assign then save(), rather than findByIdAndUpdate, so the full schema
  // validation runs, including the follow-up vs applied date check.
  Object.assign(app, fields);
  await app.save();
  res.json({ success: true, data: app });
}

// DELETE /api/applications/:id
async function deleteApplication(req, res) {
  const app = await Application.findByIdAndDelete(req.params.id);
  if (!app) throw new ApiError(404, 'Application not found');
  res.json({ success: true, data: { id: app._id } });
}

module.exports = {
  listApplications,
  getStats,
  getApplication,
  createApplication,
  updateApplication,
  deleteApplication,
  escapeRegex, // exported for unit tests
};
