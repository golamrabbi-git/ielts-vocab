// MongoDB connection, reused across serverless invocations.
const { MongoClient } = require("mongodb");

const uri = process.env.MONGODB_URI;
const dbName = process.env.MONGODB_DB || "ielts-vocab";
const collectionName = process.env.MONGODB_COLLECTION || "words";
const categoriesName = process.env.MONGODB_CATEGORIES || "categories";

// The two lists the site started with. Created automatically if the categories collection is empty.
const DEFAULT_CATEGORIES = [
  { slug: "awl", name: "AWL 570", order: 1 },
  { slug: "nb", name: "My Notebook", order: 2 }
];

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

async function getCategories() {
  await getCollection();
  const client = await clientPromise;
  return client.db(dbName).collection(categoriesName);
}

async function ensureCategories() {
  const cats = await getCategories();
  await cats.createIndex({ slug: 1 }, { unique: true, name: "slug_unique" });
  if (await cats.countDocuments() === 0) {
    const now = new Date();
    await cats.insertMany(DEFAULT_CATEGORIES.map(c => ({ ...c, createdAt: now })));
  }
  return cats;
}

async function ensureIndexes(col) {
  await col.createIndex({ list: 1, word: 1 }, { unique: true, name: "list_word_unique" });
  await col.createIndex({ id: 1 }, { unique: true, name: "id_unique" });
}

module.exports = { getCollection, getCategories, ensureCategories, ensureIndexes, dbName, collectionName, categoriesName };
