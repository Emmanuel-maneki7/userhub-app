// Cifra de una sola vez todas las contraseñas que sigan en texto plano.
// Uso (con DATABASE_URL configurada):  npm run hash-passwords
require('dotenv').config();
const bcrypt = require('bcryptjs');
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();
const isHashed = (v) => typeof v === 'string' && /^\$2[aby]\$\d{2}\$/.test(v);

(async () => {
  const users = await prisma.user.findMany({ select: { id: true, nickname: true, password: true } });
  let count = 0;
  for (const u of users) {
    if (isHashed(u.password)) continue;
    await prisma.user.update({ where: { id: u.id }, data: { password: await bcrypt.hash(u.password, 10) } });
    count++;
  }
  console.log(`Listo: ${count} contraseña(s) cifradas de ${users.length} usuario(s).`);
})()
  .catch((e) => { console.error(e); process.exitCode = 1; })
  .finally(() => prisma.$disconnect());
