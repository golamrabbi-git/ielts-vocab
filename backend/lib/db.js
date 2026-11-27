// MongoDB connection, reused across serverless invocations.
const { MongoClient } = require("mongodb");

const uri = process.env.MONGODB_URI;
const dbName = process.env.MONGODB_DB || "ElectroMart";
const collectionName = process.env.MONGODB_COLLECTION || "ielts_words";

let clientPromise = globalThis.__ieltsMongo;

async function getCollection() {
  if (!uri) throw new Error("MONGODB_URI is not set");
  if (!clientPromise) {
    clientPromise = new MongoClient(uri, { maxPoolSize: 5 }).connect();
    globalThis.__ieltsMongo = clientPromise;
  }
  const client = await clientPromise;
  return client.db(dbName).collection(collectionName);
}

async function ensureIndexes(col) {
  await col.createIndex({ list: 1, word: 1 }, { unique: true, name: "list_word_unique" });
  await col.createIndex({ id: 1 }, { unique: true, name: "id_unique" });
}

module.exports = { getCollection, ensureIndexes, dbName, collectionName };
