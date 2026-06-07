const { Client, neonConfig } = require('@neondatabase/serverless');
const ws = require('ws');
neonConfig.webSocketConstructor = ws;

const connectionString = "postgresql://neondb_owner:npg_wO7s0IDyPApa@ep-blue-forest-aqw8myqn-pooler.c-8.us-east-1.aws.neon.tech/neondb?sslmode=require";
const client = new Client({ connectionString });

async function run() {
  await client.connect();
  const res = await client.query("SELECT id, name, email, username, role FROM \"user\"");
  console.log("USERS IN DATABASE:", res.rows);
  const sess = await client.query("SELECT id, \"userId\", token, \"expiresAt\" FROM \"session\"");
  console.log("SESSIONS IN DATABASE:", sess.rows);
  await client.end();
}

run().catch(async (e) => {
  console.error(e);
  await client.end().catch(() => {});
});
