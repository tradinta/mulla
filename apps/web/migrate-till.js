import { Pool, neonConfig } from "@neondatabase/serverless";
import ws from "ws";
import fs from "fs";

let connectionString;
try {
  const envContent = fs.readFileSync(".env", "utf8");
  const match = envContent.match(/DATABASE_URL=["']?([^"'\r\n]+)["']?/);
  if (match) connectionString = match[1];
} catch (e) {
  // Try root .env
  try {
    const envContent = fs.readFileSync("../../.env", "utf8");
    const match = envContent.match(/DATABASE_URL=["']?([^"'\r\n]+)["']?/);
    if (match) connectionString = match[1];
  } catch (err) {}
}
console.log("Using DATABASE_URL:", connectionString ? connectionString.substring(0, 30) + "..." : "undefined");

if (!connectionString) {
  console.error("DATABASE_URL is not set!");
  process.exit(1);
}

neonConfig.webSocketConstructor = ws;

async function run() {
  const pool = new Pool({ connectionString });
  try {
    console.log("Connecting to database via WebSockets (port 443)...");
    const client = await pool.connect();
    console.log("Connected! Creating system_setting table...");
    
    await client.query(`
      CREATE TABLE IF NOT EXISTS "system_setting" (
        "key" TEXT PRIMARY KEY,
        "value" TEXT NOT NULL
      );
    `);
    
    console.log("Table 'system_setting' verified/created successfully!");
    client.release();
  } catch (err) {
    console.error("Migration failed:", err);
  } finally {
    await pool.end();
  }
}

run();
