const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();

async function main() {
  const users = await prisma.user.findMany();
  console.log("--- USERS ---");
  console.log(users.map(u => ({ id: u.id, name: u.name, username: u.username, role: u.role })));

  const sessions = await prisma.session.findMany({ include: { user: true } });
  console.log("--- SESSIONS ---");
  console.log(sessions.map(s => ({
    id: s.id,
    userId: s.userId,
    username: s.user.username,
    role: s.user.role,
    expiresAt: s.expiresAt,
    token: s.token.substring(0, 10) + "..."
  })));
}

main().catch(console.error).finally(() => prisma.$disconnect());
