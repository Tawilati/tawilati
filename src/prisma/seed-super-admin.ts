import bcrypt from "bcryptjs";
import { prisma } from "../lib/db";
import { seedDemo } from "./seed";

const SUPER_ADMIN_EMAIL = "husssienzoughaib@gmail.com";
const SUPER_ADMIN_PASSWORD = "aliisGood220";

async function main() {

  const passwordHash = await bcrypt.hash(SUPER_ADMIN_PASSWORD, 10);
  const { business } = await prisma.$transaction(async (tx) => {
    await tx.platformUser.upsert({
      where: { email: SUPER_ADMIN_EMAIL },
      update: {},
      create: {
        name: "Demo Super Admin",
        email: SUPER_ADMIN_EMAIL,
        passwordHash,
        isVerified: false,
      },
    });

    return seedDemo(tx);
  });

  console.log(`Seeded "${business.name}" and ensured Super Admin ${SUPER_ADMIN_EMAIL} exists.`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
