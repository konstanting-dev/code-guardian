import { MongoClient, Db } from 'mongodb';

interface DatabaseConfig {
  uri: string;
  dbName: string;
}

function getConfig(): DatabaseConfig {
  const uri = process.env.MONGODB_URI;
  const dbName = process.env.MONGODB_DB;

  if (!uri || !dbName) {
    throw new Error(
      'Missing required environment variables: MONGODB_URI and MONGODB_DB'
    );
  }

  return { uri, dbName };
}

class Database {
  private client: MongoClient | null = null;
  private db: Db | null = null;
  private connecting: Promise<Db> | null = null;

  async connect(): Promise<Db> {
    if (this.db) {
      return this.db;
    }

    if (this.connecting) {
      return this.connecting;
    }

    this.connecting = this.establishConnection();

    try {
      const db = await this.connecting;
      return db;
    } finally {
      this.connecting = null;
    }
  }

  private async establishConnection(): Promise<Db> {
    const config = getConfig();

    console.log(`[Database] Connecting to MongoDB...`);

    this.client = new MongoClient(config.uri, {
      maxPoolSize: 10,
      minPoolSize: 2,
      serverSelectionTimeoutMS: 5000,
      connectTimeoutMS: 10000,
    });

    await this.client.connect();

    await this.client.db('admin').command({ ping: 1 });

    this.db = this.client.db(config.dbName);

    console.log(`[Database] Connected to MongoDB database: ${config.dbName}`);

    await this.createIndexes();

    return this.db;
  }

  private async createIndexes(): Promise<void> {
    if (!this.db) return;

    const collection = this.db.collection('scans');

    await collection.createIndex({ scanId: 1 }, { unique: true });

    console.log('[Database] Indexes created');
  }

  getDb(): Db {
    if (!this.db) {
      throw new Error('Database not connected. Call connect() first.');
    }
    return this.db;
  }

  isConnected(): boolean {
    return this.db !== null;
  }

  async disconnect(): Promise<void> {
    if (this.client) {
      console.log('[Database] Disconnecting from MongoDB...');
      await this.client.close();
      this.client = null;
      this.db = null;
      console.log('[Database] Disconnected from MongoDB');
    }
  }
}

export const database = new Database();
