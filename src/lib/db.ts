import path from "node:path";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { PrismaClient } from "../generated/prisma/client";

const prismaGlobal = globalThis as unknown as { prisma?: PrismaClient };

const databaseUrl =
  process.env.DATABASE_URL ?? `file:${path.resolve(process.cwd(), "dev.db")}`;

const adapter = new PrismaBetterSqlite3({ url: databaseUrl });

export const prisma =
  prismaGlobal.prisma ??
  new PrismaClient({
    adapter,
  });

if (process.env.NODE_ENV !== "production") {
  prismaGlobal.prisma = prisma;
}
