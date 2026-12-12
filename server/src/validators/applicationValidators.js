const { body, param, query } = require('express-validator');
const { STATUSES, JOB_TYPES } = require('../models/Application');

// Request-level validation. The Mongoose schema validates again before
// saving, but checking here gives faster, clearer 400 responses and keeps
// bad input away from the database layer.

const idParam = [param('id').isMongoId().withMessage('Invalid application id')];

// Rules shared by create and update. `optional` controls whether
// company and role must be present (create) or may be omitted (update).
function fieldRules({ optional }) {
  const req = (chain) => (optional ? chain.optional() : chain);
  return [
    req(body('company'))
      .isString().withMessage('Company must be text')
      .trim()
      .notEmpty().withMessage('Company is required')
      .isLength({ max: 100 }).withMessage('Company must be at most 100 characters'),
    req(body('role'))
      .isString().withMessage('Role must be text')
      .trim()
      .notEmpty().withMessage('Role is required')
      .isLength({ max: 100 }).withMessage('Role must be at most 100 characters'),
    body('status').optional().isIn(STATUSES).withMessage(`Status must be one of: ${STATUSES.join(', ')}`),
    body('jobType').optional().isIn(JOB_TYPES).withMessage(`Job type must be one of: ${JOB_TYPES.join(', ')}`),
    body('location').optional().isString().trim().isLength({ max: 100 }).withMessage('Location must be at most 100 characters'),
    body('jobUrl')
      .optional({ values: 'falsy' }) // allow '' to clear the URL
      .isURL({ protocols: ['http', 'https'], require_protocol: true })
      .withMessage('Job URL must be a valid http(s) URL'),
    body('appliedDate').optional().isISO8601().withMessage('Applied date must be a valid date'),
    body('followUpDate')
      .optional({ values: 'null' }) // null clears the follow-up
      .isISO8601().withMessage('Follow-up date must be a valid date'),
    body('notes').optional().isString().isLength({ max: 1000 }).withMessage('Notes must be at most 1000 characters'),
  ];
}

const createRules = fieldRules({ optional: false });

const updateRules = [
  ...idParam,
  ...fieldRules({ optional: true }),
  // An empty PATCH is almost certainly a client bug.
  body().custom((value) => {
    if (!value || Object.keys(value).length === 0) throw new Error('Request body must contain at least one field');
    return true;
  }),
];

const listRules = [
  query('status').optional().isIn(STATUSES).withMessage(`Status must be one of: ${STATUSES.join(', ')}`),
  query('search').optional().isString().isLength({ max: 100 }).withMessage('Search must be at most 100 characters'),
  query('sort').optional().isIn(['newest', 'oldest', 'company', 'followUp']).withMessage('Sort must be newest, oldest, company or followUp'),
  query('page').optional().isInt({ min: 1 }).withMessage('Page must be a positive integer'),
  query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Limit must be between 1 and 100'),
];

module.exports = { idParam, createRules, updateRules, listRules };
