import { PrismaClient } from "@prisma/client";
import { PrismaLibSql } from "@prisma/adapter-libsql";

// The DB lives outside the project directory because libsql file: URLs
// don't handle Windows paths with spaces (e.g. "New folder (48)")
const DB_URL = "file:C:/bizcore/dev.db";

function makePrisma(): PrismaClient {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const adapter = new PrismaLibSql({ url: DB_URL } as any);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return new PrismaClient({ adapter } as any) as PrismaClient;
}

const g = globalThis as unknown as { prisma?: PrismaClient };
export const prisma: PrismaClient = g.prisma ?? (g.prisma = makePrisma());
