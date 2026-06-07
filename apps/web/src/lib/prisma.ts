import { PrismaClient } from "@prisma/client";
import { Pool, neonConfig } from "@neondatabase/serverless";
import { PrismaNeon } from "@prisma/adapter-neon";
import ws from "ws";

// Use ws library for WebSockets in Node.js
if (typeof window === "undefined") {
  neonConfig.webSocketConstructor = ws;
}

const globalForPrisma = globalThis as unknown as { prisma: PrismaClient };

let prismaInstance: PrismaClient;

if (globalForPrisma.prisma) {
  prismaInstance = globalForPrisma.prisma;
} else {
  const connectionString = process.env.DATABASE_URL;
  console.log("[PrismaInit] DATABASE_URL starts with postgresql:", connectionString ? connectionString.startsWith("postgresql") : false);
  console.log("[PrismaInit] DATABASE_URL value:", connectionString ? connectionString.substring(0, 30) + "..." : "undefined");
  if (connectionString && connectionString.startsWith("postgresql")) {
    const pool = new Pool({ connectionString });
    const adapter = new PrismaNeon(pool);
    prismaInstance = new PrismaClient({ adapter, log: ['query', 'info', 'warn', 'error'] });
  } else {
    prismaInstance = new PrismaClient({ log: ['query', 'info', 'warn', 'error'] });
  }
}

export const prisma = prismaInstance;

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
