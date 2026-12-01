/* Cria o administrador e os planos iniciais. Pode ser rodado mais de uma vez:
   só cria o que ainda não existe. Uso: npm run seed */
import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const email = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
  const senha = process.env.ADMIN_SENHA || '';
  if (!email || senha.length < 8) {
    throw new Error('Defina ADMIN_EMAIL e ADMIN_SENHA (8 ou mais caracteres) no arquivo .env.');
  }

  const existe = await prisma.usuario.findUnique({ where: { email } });
  if (!existe) {
    await prisma.usuario.create({ data: { email, senhaHash: await bcrypt.hash(senha, 12) } });
    console.log(`Administrador criado: ${email}`);
  } else {
    console.log(`Administrador já existe: ${email}`);
  }

  if ((await prisma.plano.count()) === 0) {
    await prisma.plano.createMany({
      data: [
        { nome: 'Mensal', valor: 120, meses: 1, freq: 3 },
        { nome: 'Trimestral', valor: 300, meses: 3, freq: 3 },
        { nome: 'Anual', valor: 1000, meses: 12, freq: 3 },
      ],
    });
    console.log('Planos iniciais criados: Mensal, Trimestral e Anual.');
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
