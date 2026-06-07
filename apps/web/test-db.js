const { Client } = require('pg');

const connectionString = "postgresql://neondb_owner:npg_wO7s0IDyPApa@ep-blue-forest-aqw8myqn-pooler.c-8.us-east-1.aws.neon.tech:443/neondb?sslmode=require";

console.log("Connecting with disabled certificate verification...");

const client = new Client({ 
  connectionString,
  ssl: { rejectUnauthorized: false }
});

client.connect()
  .then(() => {
    console.log("SUCCESS! Connected to Neon successfully.");
    client.end();
  })
  .catch(err => {
    console.error("FAILURE! Connection error details:");
    console.error(err);
  });
