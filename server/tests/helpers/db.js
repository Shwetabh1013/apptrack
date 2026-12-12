const mongoose = require('mongoose');

// Uses MONGO_TEST_URI if you set one (e.g. a local test database);
// otherwise starts a throwaway in-memory MongoDB. The first run downloads
// a MongoDB binary, so it needs internet access once.
let memoryServer;

async function connect() {
  let uri = process.env.MONGO_TEST_URI;
  if (!uri) {
    const { MongoMemoryServer } = require('mongodb-memory-server');
    memoryServer = await MongoMemoryServer.create();
    uri = memoryServer.getUri();
  }
  await mongoose.connect(uri);
}

async function clear() {
  const collections = await mongoose.connection.db.collections();
  await Promise.all(collections.map((c) => c.deleteMany({})));
}

async function close() {
  await mongoose.connection.dropDatabase();
  await mongoose.connection.close();
  if (memoryServer) await memoryServer.stop();
}

module.exports = { connect, clear, close };
