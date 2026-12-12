const mongoose = require('mongoose');

// Allowed values live in one place so the model, the request validators
// and the stats endpoint all agree on them.
const STATUSES = ['Wishlist', 'Applied', 'OA', 'Interview', 'Offer', 'Rejected'];
const JOB_TYPES = ['Internship', 'Full-time', 'Part-time', 'Contract'];

const applicationSchema = new mongoose.Schema(
  {
    company: {
      type: String,
      required: [true, 'Company is required'],
      trim: true,
      maxlength: [100, 'Company must be at most 100 characters'],
    },
    role: {
      type: String,
      required: [true, 'Role is required'],
      trim: true,
      maxlength: [100, 'Role must be at most 100 characters'],
    },
    status: {
      type: String,
      enum: { values: STATUSES, message: 'Invalid status: {VALUE}' },
      default: 'Applied',
    },
    jobType: {
      type: String,
      enum: { values: JOB_TYPES, message: 'Invalid job type: {VALUE}' },
      default: 'Internship',
    },
    location: { type: String, trim: true, maxlength: 100, default: '' },
    jobUrl: {
      type: String,
      trim: true,
      default: '',
      validate: {
        // Empty is allowed; otherwise it must be an http(s) URL.
        validator: (v) => v === '' || /^https?:\/\/\S+$/i.test(v),
        message: 'Job URL must start with http:// or https://',
      },
    },
    appliedDate: { type: Date, default: Date.now },
    followUpDate: { type: Date, default: null },
    notes: { type: String, trim: true, maxlength: [1000, 'Notes must be at most 1000 characters'], default: '' },
  },
  { timestamps: true } // adds createdAt / updatedAt
);

// A follow-up cannot be scheduled before the application was sent.
applicationSchema.path('followUpDate').validate(function (value) {
  // Updates go through document.save() in the controller, so `this` is
  // always the full document here and both dates are available.
  if (!value) return true;
  return !this.appliedDate || value >= this.appliedDate;
}, 'Follow-up date cannot be before the applied date');

// Speeds up the most common queries: filter by status, newest first.
applicationSchema.index({ status: 1, appliedDate: -1 });

const Application = mongoose.model('Application', applicationSchema);

module.exports = { Application, STATUSES, JOB_TYPES };
