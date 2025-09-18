import { z } from 'zod';

export const loginSchema = z.object({
  email: z.string().email({ message: "L'email doit être valide." }),
  password: z.string().min(6, { message: "Le mot de passe doit contenir au moins 6 caractères." }),
});

export const ficheCreationSchema = z.object({
  description: z.string().min(1, { message: "La description est requise." }),
  referentData: z.any().nullable().optional(),
  familyDetailedData: z.any().nullable().optional(),
  childrenData: z.any().nullable().optional(),
  workshopPropositions: z.any().nullable().optional(),
  familyConsent: z.boolean().optional(),
});

export const ficheUpdateSchema = ficheCreationSchema.partial();

export const assignmentSchema = z.object({
  assignedOrgId: z.string().min(1, { message: "L'ID de l'organisation est requis." }),
});

export const commentSchema = z.object({
  content: z.string().min(1, { message: "Le contenu du commentaire est requis." }),
});

export const organizationSchema = z.object({
  name: z.string().min(1, { message: "Le nom de l'organisation est requis." }),
  type: z.string().min(1, { message: "Le type de l'organisation est requis." }),
  epciId: z.string().min(1, { message: "L'ID de l'EPCI est requis." }),
  addressLine1: z.string().optional().nullable(),
  postalCode: z.string().min(5).max(5).optional().nullable(),
  city: z.string().optional().nullable(),
  // CORRECTION CLÉ: Les champs de contact sont optionnels ET peuvent être null
  contactName: z.string().optional().nullable(),
  contactEmail: z.string().email({ message: "L'email de contact doit être valide." }).optional().nullable(),
  contactPhone: z.string().optional().nullable(),
});

export const userProfileUpdateSchema = z.object({
  structure: z.string().optional().nullable(),
  phone: z.string().optional().nullable(),
  password: z.string().min(6).optional(),
});
