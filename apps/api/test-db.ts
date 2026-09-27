import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();
prisma.item
  .findFirst()
  .then((item) => console.log(JSON.stringify(item, null, 2)))
  .catch(console.error)
  .finally(() => prisma.$disconnect());
