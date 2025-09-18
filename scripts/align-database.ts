// scripts/align-database.ts
import { Pool } from 'pg';

if (!process.env.DATABASE_URL) {
  throw new Error('DATABASE_URL must be set');
}

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

async function main() {
  const client = await pool.connect();
  
  try {
    console.log('🔧 Début de la migration d\'alignement...');
    
    // 1. Renommer fiche_navettes -> fiches
    console.log('📝 Renommage fiche_navettes -> fiches...');
    await client.query('ALTER TABLE IF EXISTS fiche_navettes RENAME TO fiches;');
    
    // 2. Ajustements table organizations
    console.log('🏢 Ajustements table organizations...');
    await client.query('ALTER TABLE organizations RENAME COLUMN org_id TO id;');
    
    // Ajouter colonnes manquantes
    await client.query(`
      ALTER TABLE organizations 
      ADD COLUMN IF NOT EXISTS type VARCHAR(255) DEFAULT 'CS',
      ADD COLUMN IF NOT EXISTS address_line_1 VARCHAR(255),
      ADD COLUMN IF NOT EXISTS postal_code VARCHAR(5),
      ADD COLUMN IF NOT EXISTS city VARCHAR(255);
    `);
    
    // Migrer les données type
    await client.query(`
      UPDATE organizations SET type = CASE 
        WHEN name ILIKE '%EVS%' THEN 'EVS'
        WHEN name ILIKE '%CS%' OR name ILIKE '%Centre Social%' THEN 'CS'
        WHEN name ILIKE '%FEVES%' OR name ILIKE '%Conseil%' THEN 'OTHER'
        ELSE 'CS'
      END;
    `);
    
    // 3. Ajustements table audit_logs
    console.log('📋 Ajustements table audit_logs...');
    await client.query(`
      ALTER TABLE audit_logs 
      RENAME COLUMN actor_id TO user_id;
    `);
    await client.query(`
      ALTER TABLE audit_logs 
      RENAME COLUMN entity TO entity_type;
    `);
    await client.query(`
      ALTER TABLE audit_logs 
      RENAME COLUMN meta TO metadata;
    `);
    await client.query(`
      ALTER TABLE audit_logs 
      RENAME COLUMN created_at TO timestamp;
    `);
    
    // 4. Ajustements table workshops
    console.log('🎯 Ajustements table workshops...');
    await client.query(`
      ALTER TABLE workshops 
      ADD COLUMN IF NOT EXISTS type VARCHAR(255) DEFAULT 'ATELIER';
    `);
    
    // 5. Mise à jour des ID pour utiliser CUID au lieu d'UUID
    console.log('🔑 Conversion des IDs...');
    // Note: On garde les IDs existants pour préserver les relations
    
    // 6. Vérifications finales
    console.log('✅ Vérifications finales...');
    const tableCheck = await client.query(`
      SELECT table_name FROM information_schema.tables 
      WHERE table_schema = 'public' 
      ORDER BY table_name;
    `);
    
    console.log('📊 Tables présentes:', tableCheck.rows.map(r => r.table_name));
    
    const ficheCount = await client.query('SELECT COUNT(*) FROM fiches;');
    console.log(`📄 Nombre de fiches: ${ficheCount.rows[0].count}`);
    
    const userCount = await client.query('SELECT COUNT(*) FROM users;');
    console.log(`👥 Nombre d'utilisateurs: ${userCount.rows[0].count}`);
    
    console.log('✨ Migration terminée avec succès !');
    
  } catch (error) {
    console.error('❌ Erreur durant la migration:', error);
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
}

main().catch((err) => {
  console.error('💥 Échec de la migration:', err);
  process.exit(1);
});