// Loads sample data so the UI has something to show: `npm run seed`
require('dotenv').config({ quiet: true });
const mongoose = require('mongoose');
const connectDB = require('./config/db');
const { Application } = require('./models/Application');

const daysAgo = (n) => new Date(Date.now() - n * 24 * 60 * 60 * 1000);

const samples = [
  { company: 'Frigga Cloud Labs', role: 'Software Developer Intern', status: 'OA', jobType: 'Internship', location: 'Remote', appliedDate: daysAgo(3), followUpDate: daysAgo(-2), notes: 'Build a MERN app in 72 hours.' },
  { company: 'Acme Analytics', role: 'ML Engineer Intern', status: 'Applied', jobType: 'Internship', location: 'Bengaluru', appliedDate: daysAgo(12), followUpDate: daysAgo(1), notes: 'Referral from senior.' },
  { company: 'Northwind Systems', role: 'Data Analyst', status: 'Interview', jobType: 'Full-time', location: 'Gurugram', appliedDate: daysAgo(20), followUpDate: daysAgo(-5) },
  { company: 'Globex', role: 'Backend Developer Intern', status: 'Rejected', jobType: 'Internship', location: 'Pune', appliedDate: daysAgo(30) },
  { company: 'Initech', role: 'AI Research Intern', status: 'Wishlist', jobType: 'Internship', location: 'Hyderabad', appliedDate: daysAgo(0) },
  { company: 'Umbrella Labs', role: 'Full Stack Developer', status: 'Offer', jobType: 'Full-time', location: 'Jaipur', appliedDate: daysAgo(40) },
];

(async () => {
  await connectDB(process.env.MONGO_URI);
  await Application.deleteMany({});
  await Application.insertMany(samples);
  console.log(`Seeded ${samples.length} applications`);
  await mongoose.connection.close();
})().catch((err) => {
  console.error(err);
  process.exit(1);
});
