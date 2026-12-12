// Must match the enums in server/src/models/Application.js
export const STATUSES = ['Wishlist', 'Applied', 'OA', 'Interview', 'Offer', 'Rejected'];
export const JOB_TYPES = ['Internship', 'Full-time', 'Part-time', 'Contract'];

export const STATUS_LABELS = {
  Wishlist: 'Wishlist',
  Applied: 'Applied',
  OA: 'Online Assessment',
  Interview: 'Interview',
  Offer: 'Offer',
  Rejected: 'Rejected',
};

export const SORT_OPTIONS = [
  { value: 'newest', label: 'Newest first' },
  { value: 'oldest', label: 'Oldest first' },
  { value: 'company', label: 'Company A–Z' },
  { value: 'followUp', label: 'Follow-up date' },
];

export const PAGE_SIZE = 10;
