// server/create-admin.ts (Version "Table Rase")

import { db } from './db';
import { users } from '../shared/schema';
import bcrypt from 'bcryptjs';
import { eq } from 'drizzle-orm';

async function main() {
  console.log('--- Script de réinitialisation FORCÉE de l\'administrateur ---');
  const adminEmail = 'admin@passerelle.cap';
  const adminPassword = 'SuperAdmin123!';

  // ÉTAPE 1 : On supprime l'utilisateur pour éliminer tout ancien hash corrompu.
  console.log(`Tentative de suppression de l'utilisateur existant "${adminEmail}"...`);
  await db.delete(users).where(eq(users.email, adminEmail));
  console.log('Utilisateur précédent supprimé (ou n\'existait pas).');

  // ÉTAPE 2 : On le recrée de zéro avec un hash neuf et garanti.
  console.log('Hachage du nouveau mot de passe...');
  const passwordHash = await bcrypt.hash(adminPassword, 12);

  console.log(`Création de l'utilisateur "${adminEmail}"...`);
  await db.insert(users).values({
    email: adminEmail,
    passwordHash: passwordHash,
    firstName: 'Admin',
    lastName: 'Principal',
    role: 'ADMIN', // Assurez-vous que "ADMIN" est la bonne valeur pour votre énumération de rôle.
    isActive: true,
  });

  console.log(`✅ L'utilisateur "${adminEmail}" a été créé proprement avec le mot de passe "${adminPassword}".`);
  console.log('--- Fin du script ---');
}

main()
  .catch((err) => {
    console.error('❌ Une erreur est survenue :', err);
    process.exit(1);
  })
  .finally(() => {
    process.exit(0);
  });