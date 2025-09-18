import { drizzle, type NodePgDatabase } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import * as schema from '../shared/schema';
import { eq, ilike, or, and, asc } from 'drizzle-orm';import type {
  NewOrganization,
  NewFiche,
  InsertComment,
  User,
  Organization,
  Fiche,
  Comment,
  Epci,
  Workshop,
  WorkshopObjective
} from '../shared/schema';

export class ConflictError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ConflictError';
  }
}

class StorageService {
  private db: NodePgDatabase<typeof schema>;
  private pool: Pool;

  constructor(connectionString: string) {
    this.pool = new Pool({ connectionString });
    this.db = drizzle(this.pool, { schema });
  }

  async close() {
    await this.pool.end();
  }

  // User methods
  async getUser(id: string): Promise<User | undefined> {
    return this.db.query.users.findFirst({
      where: eq(schema.users.id, id),
    });
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    return this.db.query.users.findFirst({
      where: eq(schema.users.email, email),
    });
  }

  async getAllUsers(): Promise<User[]> {
    return this.db.query.users.findMany();
  }

 async createUser(user: { email: string; passwordHash: string; firstName: string; lastName: string; role: string }): Promise<User> {
  const result = await this.db.insert(schema.users).values(user).returning();
  return result[0]; // Prendre le premier élément du tableau retourné
}

  async updateUser(id: string, updateData: Partial<User>): Promise<User | undefined> {
    const [result] = await this.db.update(schema.users).set(updateData).where(eq(schema.users.id, id)).returning();
    return result;
  }

  // Organization methods
  async createOrganization(organization: NewOrganization): Promise<Organization> {
    console.log('CREATE ORGANIZATION - Données reçues :', organization);
    const existing = await this.db.query.organizations.findFirst({
      where: eq(schema.organizations.name, organization.name)
    });
    if (existing) {
      throw new ConflictError('Cette organisation existe déjà.');
    }
    const [result] = await this.db.insert(schema.organizations).values(organization).returning();
    console.log('CREATE ORGANIZATION - Résultat de la BDD :', result);
    return result;
  }

  async getOrganization(id: string): Promise<Organization | undefined> {
    return this.db.query.organizations.findFirst({
      where: eq(schema.organizations.id, id),
    });
  }

  async getAllOrganizations(): Promise<Organization[]> {
    return this.db.query.organizations.findMany();
  }

  async getOrganizationsByEpci(epciId: string): Promise<Organization[]> {
    return this.db.query.organizations.findMany({
      where: eq(schema.organizations.epciId, epciId),
    });
  }
  
  // Correction de la logique de mise à jour de l'organisation
  // La logique est correcte. Les erreurs proviennent du manque de synchronisation
  // avec le schéma de validation Zod.
  async updateOrganization(id: string, updateData: Partial<NewOrganization>): Promise<Organization | undefined> {
    console.log('UPDATE ORGANIZATION - ID reçu :', id);
    console.log('UPDATE ORGANIZATION - Données reçues :', updateData);
    const [result] = await this.db.update(schema.organizations).set(updateData).where(eq(schema.organizations.id, id)).returning();
    console.log('UPDATE ORGANIZATION - Résultat de la BDD :', result);
    return result;
  }

  async deleteOrganization(id: string): Promise<boolean> {
    const result = await this.db.delete(schema.organizations).where(eq(schema.organizations.id, id));
    return (result.rowCount || 0) > 0;
  }


  // EPCI methods
  async getAllEpcis(): Promise<Epci[]> {
    return this.db.query.epcis.findMany();
  }

  // Fiche methods
  async getAllFiches(filters: { state?: string; assignedOrgId?: string; search?: string; emitterId?: string }): Promise<Fiche[]> {
    const whereClause = [];
    if (filters.state) {
      whereClause.push(eq(schema.fiches.state, filters.state as (typeof schema.ficheStatesEnum)[number]));
    }
    if (filters.assignedOrgId) {
      whereClause.push(eq(schema.fiches.assignedOrgId, filters.assignedOrgId));
    }
    if (filters.emitterId) {
      whereClause.push(eq(schema.fiches.emitterId, filters.emitterId));
    }
    if (filters.search) {
      whereClause.push(or(
        ilike(schema.fiches.ref, `%${filters.search}%`),
        ilike(schema.fiches.description, `%${filters.search}%`)
      ));
    }

    return this.db.query.fiches.findMany({
      where: whereClause.length ? and(...whereClause) : undefined,
      orderBy: (fiches, { desc }) => [desc(fiches.createdAt)],
    });
  }

  async getFiche(id: string): Promise<Fiche | undefined> {
    return this.db.query.fiches.findFirst({
      where: eq(schema.fiches.id, id),
    });
  }

  async createFiche(ficheData: NewFiche): Promise<Fiche> {
    const [result] = await this.db.insert(schema.fiches).values(ficheData).returning();
    return result;
  }
  
  async updateFiche(id: string, updateData: Partial<Fiche>): Promise<Fiche | undefined> {
    const [result] = await this.db.update(schema.fiches).set(updateData).where(eq(schema.fiches.id, id)).returning();
    return result;
  }

  async deleteFiche(id: string): Promise<boolean> {
    const result = await this.db.delete(schema.fiches).where(eq(schema.fiches.id, id));
    return (result.rowCount || 0) > 0;
  }

  // Comment methods
  async getComments(ficheId: string): Promise<Comment[]> {
    return this.db.query.comments.findMany({
      where: eq(schema.comments.ficheId, ficheId),
      orderBy: (comments, { asc }) => [asc(comments.createdAt)],
    });
  }

  async createComment(commentData: InsertComment): Promise<Comment> {
    const [result] = await this.db.insert(schema.comments).values(commentData).returning();
    return result;
  }

  // Workshop methods
async getAllWorkshops(): Promise<Workshop[]> {
  return this.db.query.workshops.findMany({
    orderBy: (workshops, { asc }) => [asc(workshops.name)],
  });
}


  async getWorkshopsByObjective(objectiveId: string): Promise<Workshop[]> {
    return this.db.query.workshops.findMany({
      where: eq(schema.workshops.objectiveId, objectiveId),
    });
  }

  async getAllWorkshopObjectives(): Promise<WorkshopObjective[]> {
    return this.db.query.workshopObjectives.findMany();
  }

  async getWorkshopObjective(id: string): Promise<WorkshopObjective | undefined> {
    return this.db.query.workshopObjectives.findFirst({
      where: eq(schema.workshopObjectives.id, id),
    });
  }
}

export const storage = new StorageService(process.env.DATABASE_URL || 'postgresql://user:password@localhost:5432/db');
