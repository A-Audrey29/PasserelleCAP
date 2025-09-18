// scripts/seed.ts - VERSION CORRIGÉE
import { fileURLToPath } from 'url';
import fs from 'fs';
import path from 'path';
import { db } from '../server/db.js'; // CORRECTION: Import depuis server/db.ts
import { epcis, organizations, users, fiches } from '../shared/schema.js';
import { hashPassword } from '../server/auth.js';

// Helper pour obtenir le chemin du répertoire actuel en contexte ESM
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/**
 * Analyse une chaîne de caractères CSV simple.
 * NOTE : Ce parseur est basique et ne gère pas tous les cas complexes.
 */
function parseCsv(content: string): Record<string, string>[] {
  const lines = content.trim().split('\n');
  const header = lines[0].split(',').map(h => h.trim());
  return lines.slice(1).map(line => {
    const values = line.split(',').map(v => v.trim());
    const obj: Record<string, string> = {};
    header.forEach((h, i) => {
      obj[h] = values[i] || '';
    });
    return obj;
  });
}

/**
 * Charge les organisations depuis le fichier CSV.
 */
function loadOrganizations(csvPath: string) {
  if (!fs.existsSync(csvPath)) {
    console.warn(`Fichier CSV non trouvé à ${csvPath}, utilisation de données par défaut.`);
    return [
      { 'Nom': 'Organisation Test', 'EPCI': 'Communauté d\'agglomération - Cap Excellence.', 'Adresse': '123 rue Test', 'Ville': 'Test City' }
    ];
  }
  
  const csv = fs.readFileSync(csvPath, 'utf8');
  const data = parseCsv(csv);
  return data.filter(o => o['Nom'] && o['EPCI']); // Filtrer les lignes invalides
}

async function main() {
  console.log('--- Début du script de seeding ---');

  try {
    // 1. Nettoyage des tables pour garantir un état propre
    console.log('Nettoyage des tables...');
    await db.delete(fiches);
    await db.delete(users);
    await db.delete(organizations);
    await db.delete(epcis);
    console.log('Tables nettoyées.');

    // 2. Seeding des EPCI
    console.log('Seeding des EPCI...');
    const csvPath = path.resolve(__dirname, 'data/organizations.csv');
    const organizationsCsv = loadOrganizations(csvPath);
    const epciNames = Array.from(new Set(organizationsCsv.map(o => o['EPCI']))).filter(Boolean);
    
    const epcisInserted = await db.insert(epcis).values(epciNames.map(name => ({ name }))).returning();
    const epciMap = new Map(epcisInserted.map(e => [e.name, e.id]));
    console.log(`${epcisInserted.length} EPCI créés.`);

    // 3. Seeding des Organisations
    console.log('Seeding des Organisations...');
    const orgsToInsert = organizationsCsv.map(o => ({
      name: o['Nom'] || 'Nom non renseigné',
      type: 'CS', // Valeur par défaut
      epciId: epciMap.get(o['EPCI'])!,
      // Utilisation des noms camelCase du schéma Drizzle
      addressLine1: o['Adresse'] || 'Adresse non renseignée',
      postalCode: '00000', // Valeur par défaut
      city: o['Ville'] || 'Ville non renseignée',
      // Gestion correcte des champs nullables
      contactName: o['Nom prénom de la Directrice'] || null,
      contactEmail: o['Contacts'] || null,
      contactPhone: o['Téléphone'] || null,
    }));

    await db.insert(organizations).values(orgsToInsert);
    console.log(`${orgsToInsert.length} organisations créées.`);

    // 4. Seeding d'un utilisateur de test (EMETTEUR)
    console.log('Seeding d\'un utilisateur de test...');
    const passwordHash = await hashPassword('password123');
    const [testUser] = await db.insert(users).values({
      email: 'emetteur@test.com',
      passwordHash,
      firstName: 'Jean',
      lastName: 'Emetteur',
      role: 'EMETTEUR',
      isActive: true, // CORRECTION: Ajout du champ manquant
    }).returning();
    console.log(`Utilisateur de test '${testUser.email}' créé.`);

    // 5. Seeding de fiches de test
    console.log('Seeding de fiches de test...');
    const fichesToInsert = [
      {
        ref: `FN-${new Date().getFullYear()}-001`,
        emitterId: testUser.id,
        state: 'DRAFT' as const,
        description: 'Ceci est une fiche de test à l\'état de brouillon.',
        familyConsent: true,
      },
      {
        ref: `FN-${new Date().getFullYear()}-002`,
        emitterId: testUser.id,
        state: 'SUBMITTED_TO_CD' as const,
        description: 'Ceci est une fiche de test soumise au CD.',
        familyConsent: true,
      },
    ];
    await db.insert(fiches).values(fichesToInsert);
    console.log(`${fichesToInsert.length} fiches de test créées.`);

    console.log('--- Script de seeding terminé avec succès ---');
    
  } catch (error) {
    console.error('Une erreur est survenue durant le seeding:', error);
    throw error;
  }
}

main().catch(err => {
  console.error('Erreur fatale:', err);
  process.exit(1);
});