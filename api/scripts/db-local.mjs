// Postgres local para desenvolvimento: `npm run db:local` (fica rodando até Ctrl+C).
import { join } from 'node:path';
import { iniciarBanco } from '../test/banco.mjs';

const banco = await iniciarBanco({
  porta: 54359, // 54329 kentro-shop, 54339 kentro-track, 54349 alquimia
  pasta: join(import.meta.dirname, '..', '.db-local'),
  persistente: true,
  banco: 'canuma',
});
console.log(`Postgres local rodando. DATABASE_URL=${banco.url}`);

const encerrar = async () => {
  await banco.parar();
  process.exit(0);
};
process.on('SIGINT', encerrar);
process.on('SIGTERM', encerrar);
setInterval(() => {}, 1 << 30);
