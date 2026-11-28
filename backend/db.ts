import dotenv from "dotenv";
import { Db, MongoClient, ServerApiVersion } from "mongodb";

dotenv.config();

const uri = process.env.MONGO_URI;
if (!uri) {
  throw new Error("MONGO_URI is not defined in .env");
}

const client = new MongoClient(uri, {
  serverApi: {
    version: ServerApiVersion.v1,
    strict: true,
    deprecationErrors: true,
  },
});

let db: Db | undefined;

export async function connectDB(): Promise<Db> {
  if (!db) {
    await client.connect();
    db = client.db("tensiocare");
    console.log("Connected to MongoDB");
  }
  return db;
}