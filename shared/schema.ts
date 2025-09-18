import { sql } from 'drizzle-orm';
import { text, integer, timestamp, serial, varchar, json, boolean, pgTable } from 'drizzle-orm/pg-core';
import { createId } from '@paralleldrive/cuid2';
import { relations } from 'drizzle-orm';

// Enums
export const rolesEnum = ['ADMIN', 'EMETTEUR', 'RELATIONS_EVS', 'CD', 'EVS_CS'] as const;
export const ficheStatesEnum = [
  'DRAFT',
  'SUBMITTED_TO_FEVES',
  'ASSIGNED_EVS',
  'ACCEPTED_BY_EVS',
  'REFUSED_BY_EVS',
  'PENDING_VALIDATION',
  'VALIDATED',
  'CANCELLED'
] as const;
export const workshopTypesEnum = ['ATELIER', 'SEANCE_INFO', 'AUTRE'] as const;

// Tables
export const users = pgTable('users', {
  id: varchar('id', { length: 255 }).primaryKey().$defaultFn(() => createId()),
  email: varchar('email', { length: 255 }).notNull().unique(),
  passwordHash: varchar('password_hash', { length: 255 }).notNull(),
  firstName: varchar('first_name', { length: 255 }).notNull(),
  lastName: varchar('last_name', { length: 255 }).notNull(),
  role: varchar('role', { enum: rolesEnum }).notNull(),
  structure: varchar('structure', { length: 255 }),
  phone: varchar('phone', { length: 20 }),
  orgId: varchar('org_id', { length: 255 }).references(() => organizations.id),
  createdAt: timestamp('created_at').notNull().default(sql`now()`),
});

export const organizations = pgTable('organizations', {
  id: varchar('id', { length: 255 }).primaryKey().$defaultFn(() => createId()),
  name: varchar('name', { length: 255 }).notNull(),
  type: varchar('type', { length: 255 }).notNull(),
  epciId: varchar('epci_id', { length: 255 }).notNull().references(() => epcis.id),
  // CORRECTION: Le nom de la colonne dans la base de données est address_line_1
  addressLine1: varchar('address_line_1', { length: 255 }), 
  postalCode: varchar('postal_code', { length: 5 }),
  city: varchar('city', { length: 255 }),
  contactName: varchar('contact_name', { length: 255 }),
  contactEmail: varchar('contact_email', { length: 255 }),
  contactPhone: varchar('contact_phone', { length: 20 }),
  createdAt: timestamp('created_at').notNull().default(sql`now()`),
});

export const epcis = pgTable('epcis', {
  id: varchar('id', { length: 255 }).primaryKey().$defaultFn(() => createId()),
  name: varchar('name', { length: 255 }).notNull().unique(),
});

export const workshops = pgTable('workshops', {
  id: varchar('id', { length: 255 }).primaryKey().$defaultFn(() => createId()),
  name: varchar('name', { length: 255 }).notNull(),
  type: varchar('type', { enum: workshopTypesEnum }).notNull(),
  objectiveId: varchar('objective_id', { length: 255 }).notNull().references(() => workshopObjectives.id),
  description: text('description'),
});

export const workshopObjectives = pgTable('workshop_objectives', {
  id: varchar('id', { length: 255 }).primaryKey().$defaultFn(() => createId()),
  name: varchar('name', { length: 255 }).notNull(),
});

export const fiches = pgTable('fiches', {
  id: varchar('id', { length: 255 }).primaryKey().$defaultFn(() => createId()),
  ref: varchar('ref', { length: 255 }).notNull().unique(),
  emitterId: varchar('emitter_id', { length: 255 }).notNull().references(() => users.id),
  assignedOrgId: varchar('assigned_org_id', { length: 255 }).references(() => organizations.id),
  state: varchar('state', { enum: ficheStatesEnum }).notNull(),
  description: text('description').notNull(),
  // JSON fields for detailed data
  referentData: json('referent_data').$type<object>(),
  familyDetailedData: json('family_detailed_data').$type<object>(),
  childrenData: json('children_data').$type<object>(),
  workshopPropositions: json('workshop_propositions').$type<object>(),
  familyConsent: boolean('family_consent').notNull().default(false),
  createdAt: timestamp('created_at').notNull().default(sql`now()`),
  updatedAt: timestamp('updated_at').notNull().default(sql`now()`).$onUpdate(() => new Date()),
});

export const comments = pgTable('comments', {
  id: serial('id').primaryKey(),
  ficheId: varchar('fiche_id', { length: 255 }).notNull().references(() => fiches.id),
  authorId: varchar('author_id', { length: 255 }).notNull().references(() => users.id),
  content: text('content').notNull(),
  createdAt: timestamp('created_at').notNull().default(sql`now()`),
});

export const auditLogs = pgTable('audit_logs', {
  id: serial('id').primaryKey(),
  userId: varchar('user_id', { length: 255 }).notNull(),
  action: varchar('action', { length: 255 }).notNull(),
  entityType: varchar('entity_type', { length: 255 }).notNull(),
  entityId: varchar('entity_id', { length: 255 }).notNull(),
  metadata: json('metadata').$type<object>(),
  timestamp: timestamp('timestamp').notNull().default(sql`now()`),
});

// Relations
export const usersRelations = relations(users, ({ one, many }) => ({
  organization: one(organizations, {
    fields: [users.orgId],
    references: [organizations.id],
  }),
  fichesEmitted: many(fiches),
  comments: many(comments),
}));

export const organizationsRelations = relations(organizations, ({ one, many }) => ({
  epci: one(epcis, {
    fields: [organizations.epciId],
    references: [epcis.id],
  }),
  users: many(users),
  fichesAssigned: many(fiches),
}));

export const fichesRelations = relations(fiches, ({ one, many }) => ({
  emitter: one(users, {
    fields: [fiches.emitterId],
    references: [users.id],
  }),
  assignedOrganization: one(organizations, {
    fields: [fiches.assignedOrgId],
    references: [organizations.id],
  }),
  comments: many(comments),
}));

export const epcisRelations = relations(epcis, ({ many }) => ({
  organizations: many(organizations),
}));

export const workshopsRelations = relations(workshops, ({ one }) => ({
  objective: one(workshopObjectives, {
    fields: [workshops.objectiveId],
    references: [workshopObjectives.id],
  }),
}));

export const workshopObjectivesRelations = relations(workshopObjectives, ({ many }) => ({
  workshops: many(workshops),
}));

export type Organization = typeof organizations.$inferSelect;
export type NewOrganization = typeof organizations.$inferInsert;
export type Fiche = typeof fiches.$inferSelect;
export type NewFiche = typeof fiches.$inferInsert;
export type User = typeof users.$inferSelect;
export type Comment = typeof comments.$inferSelect;
export type Epci = typeof epcis.$inferSelect;
export type Workshop = typeof workshops.$inferSelect;
export type WorkshopObjective = typeof workshopObjectives.$inferSelect;
