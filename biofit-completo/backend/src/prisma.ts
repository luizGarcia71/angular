import { PrismaClient } from '@prisma/client';

// Uma única instância do cliente para toda a aplicação.
export const prisma = new PrismaClient();
