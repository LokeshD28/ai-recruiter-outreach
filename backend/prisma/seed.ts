import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const email = "demo@recruiter-outreach.dev";
  const passwordHash = await bcrypt.hash("password123", 12);

  const user = await prisma.user.upsert({
    where: { email },
    update: {},
    create: {
      email,
      name: "Demo Candidate",
      passwordHash,
    },
  });

  // eslint-disable-next-line no-console
  console.log("✅ Seeded demo user:");
  // eslint-disable-next-line no-console
  console.log(`   email:    ${user.email}`);
  // eslint-disable-next-line no-console
  console.log("   password: password123");
}

main()
  .catch((err) => {
    // eslint-disable-next-line no-console
    console.error("Seed failed:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
