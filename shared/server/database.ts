import "server-only";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/shared/generated/prisma/client";
import { getServerConfig } from "./env";

const databaseGlobal = globalThis as unknown as { arusaDatabase?: PrismaClient; arusaDatabaseSchema?: string };

const getDatabase = () => {
  if (databaseGlobal.arusaDatabase && databaseGlobal.arusaDatabaseSchema === "cms-boilerplate-v3") return databaseGlobal.arusaDatabase;
  const client = new PrismaClient({ adapter: new PrismaPg({ connectionString: getServerConfig().DATABASE_URL }) });
  databaseGlobal.arusaDatabase = client;
  databaseGlobal.arusaDatabaseSchema = "cms-boilerplate-v3";
  return client;
};

export { getDatabase };
