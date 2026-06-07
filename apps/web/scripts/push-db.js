const { neon } = require('@neondatabase/serverless');
const fs = require('fs');
const path = require('path');

async function main() {
  console.log("Starting Neon database schema sync over HTTPS...");
  
  // Neon PostgreSQL Connection String (uses port 443 via HTTP Serverless)
  let dbUrl = "postgresql://neondb_owner:npg_wO7s0IDyPApa@ep-blue-forest-aqw8myqn-pooler.c-8.us-east-1.aws.neon.tech/neondb?hostaddr=52.72.123.251&sslmode=require";

  // Try parsing .env files to get the original connection string
  try {
    const rootEnvPath = path.join(__dirname, '../../../.env');
    if (fs.existsSync(rootEnvPath)) {
      const content = fs.readFileSync(rootEnvPath, 'utf8');
      const match = content.match(/DATABASE_URL="([^"]+)"/);
      if (match && match[1] && !match[1].startsWith("file:")) {
        dbUrl = match[1];
        console.log("✓ Loaded DATABASE_URL from root .env");
      }
    }
  } catch (err) {
    console.log("Could not parse root .env, using default.");
  }

  console.log(`Connecting via Neon HTTPS Serverless Gateway...`);
  
  const sql = neon(dbUrl);

  try {
    console.log("Executing DDL alterations on Neon cluster...");
    
    // Alter user table to add new multicurrency, suspension, and overdraft fields
    await sql`
      ALTER TABLE "user" 
      ADD COLUMN IF NOT EXISTS "balanceUSD" DECIMAL(65,30) NOT NULL DEFAULT 0.0,
      ADD COLUMN IF NOT EXISTS "savingsUSD" DECIMAL(65,30) NOT NULL DEFAULT 0.0,
      ADD COLUMN IF NOT EXISTS "isSuspended" BOOLEAN NOT NULL DEFAULT false,
      ADD COLUMN IF NOT EXISTS "overdraftLimit" DECIMAL(65,30) NOT NULL DEFAULT 0.0;
    `;
    console.log("✓ ALTER TABLE user succeeded.");
    // Alter transaction table to add currency support
    await sql`
      ALTER TABLE "transactions" 
      ADD COLUMN IF NOT EXISTS "currency" TEXT NOT NULL DEFAULT 'KES';
    `;
    console.log("✓ ALTER TABLE transactions succeeded.");

    console.log("🎉 Neon database schema altered successfully over HTTPS (Port 443)!");
  } catch (error) {
    console.error("❌ Failed to push schema over HTTPS:", error);
    process.exit(1);
  }
}

main();
