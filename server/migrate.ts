// server/migrate.ts - VERSION CORRIGÉE
import { drizzle } from 'drizzle-orm/node-postgres';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import { Pool } from 'pg';
import { eq } from 'drizzle-orm';
import * as schema from '../shared/schema.js';

if (!process.env.DATABASE_URL) {
  throw new Error('DATABASE_URL must be set for migrations');
}

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const db = drizzle(pool, { schema });

const fixedEpcis = [
  'Communauté d\'agglomération - Cap Excellence.',
  'Communauté d\'agglomération - Grand Sud Caraïbe.',
  'Communauté d\'Agglomération - La Riviéra du Levant.',
  'Communauté d\'agglomération - Nord Basse-Terre.',
  'Communauté d\'agglomération - Nord Grande Terre (CANGT)',
  'Communauté de communes - Marie-Galante.'
];

async function main() {
  console.log('Running migrations...');
  
  try {
    // Utiliser la nouvelle API de Drizzle pour les migrations
    await migrate(db, { migrationsFolder: './migrations' });
    console.log('Migrations finished successfully.');
  } catch (error) {
    console.error('Migration failed:', error);
    throw error;
  }

  console.log('Seeding EPCIs...');
  
  try {
    const existingEpcis = await db.select({ name: schema.epcis.name }).from(schema.epcis);
    const existingEpciNames = new Set(existingEpcis.map(epci => epci.name));

    const epcisToInsert = fixedEpcis.filter(name => !existingEpciNames.has(name));

    if (epcisToInsert.length > 0) {
      await db.insert(schema.epcis).values(epcisToInsert.map(name => ({ name })));
      console.log(`Successfully added ${epcisToInsert.length} new EPCI(s).`);
    } else {
      console.log('All fixed EPCIs already exist. No new EPCIs added.');
    }
  } catch (error) {
    console.error('EPCI seeding failed:', error);
    throw error;
  }

  await pool.end();
  process.exit(0);
}

main().catch((err) => {
  console.error('Migration script failed:', err);
  process.exit(1);
});