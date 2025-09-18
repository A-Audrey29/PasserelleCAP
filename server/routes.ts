import type { Express } from "express";
import { createServer, type Server } from "http";
import cookieParser from 'cookie-parser';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { storage, ConflictError } from "./storage";
import {
  authenticateUser,
  generateToken,
  setAuthCookie,
  clearAuthCookie,
  hashPassword
} from './auth';
import { requireAuth, requireRole, requireFicheAccess } from './middleware/rbac';
import { auditMiddleware } from './services/auditLogger';
import { transitionFicheState, getValidTransitions } from './services/stateTransitions';
import emailService from './services/emailService';
import { validate } from './middleware/validate';
import {
  loginSchema,
  ficheCreationSchema,
  assignmentSchema,
  commentSchema,
  organizationSchema,
  userProfileUpdateSchema,
  ficheUpdateSchema,
} from '../shared/zodSchemas';
import { adminOnly } from './middleware/adminOnly';
import type { NewOrganization, NewFiche } from '../shared/schema';

// Ensure uploads directory exists
const uploadsDir = path.join(process.cwd(), 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

// Configure multer for file uploads
const upload = multer({
  dest: uploadsDir,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB
  },
  fileFilter: (req, file, cb) => {
    const allowedMimes = ['application/pdf', 'image/jpeg', 'image/png', 'image/jpg'];
    if (allowedMimes.includes(file.mimes)) {
      cb(null, true);
    } else {
      cb(new Error('Type de fichier non autorisé'), false);
    }
  }
});

export async function registerRoutes(app: Express): Promise<Server> {
  app.use(cookieParser());

  // Auth routes
  app.post('/api/auth/login', validate(loginSchema), async (req, res) => {
    try {
      // Les données sont maintenant typées grâce au middleware validate
      const { email, password } = req.validatedData;
      const user = await authenticateUser(email, password);
      if (!user) {
        return res.status(401).json({ message: 'Email ou mot de passe incorrect' });
      }

      const token = generateToken(user);
      setAuthCookie(res, token);

      res.json({
        user: {
          id: user.id,
          email: user.email,
          firstName: user.firstName,
          lastName: user.lastName,
          role: user.role,
          orgId: user.orgId
        }
      });
    } catch (error) {
      console.error('Login error:', error);
      res.status(500).json({ message: 'Erreur interne du serveur' });
    }
  });

  app.post('/api/auth/logout', (req, res) => {
    clearAuthCookie(res);
    res.json({ message: 'Déconnexion réussie' });
  });

  app.get('/api/auth/me', requireAuth, async (req, res) => {
    try {
      const user = await storage.getUser(req.user.userId);
      if (!user) {
        return res.status(401).json({ message: 'Utilisateur non trouvé' });
      }

      res.json({
        user: {
          id: user.id,
          email: user.email,
          firstName: user.firstName,
          lastName: user.lastName,
          role: user.role,
          structure: user.structure,
          phone: user.phone,
          orgId: user.orgId
        }
      });
    } catch (error) {
      console.error('Get user error:', error);
      res.status(500).json({ message: 'Erreur interne du serveur' });
    }
  });

  // Self profile update endpoint
  app.put('/api/auth/profile', requireAuth, validate(userProfileUpdateSchema), auditMiddleware('update', 'UserProfile'), async (req, res) => {
    try {
      const updateData = req.validatedData;
      
      const user = await storage.updateUser(req.user.userId, updateData);
      if (!user) {
        return res.status(404).json({ message: 'Utilisateur non trouvé' });
      }

      res.json({
        user: {
          id: user.id,
          email: user.email,
          firstName: user.firstName,
          lastName: user.lastName,
          role: user.role,
          structure: user.structure,
          phone: user.phone,
          orgId: user.orgId
        }
      });
    } catch (error) {
      console.error('Update profile error:', error);
      res.status(500).json({ message: 'Erreur interne du serveur' });
    }
  });

  // Fiches routes
  app.get('/api/fiches', requireAuth, requireFicheAccess, async (req, res) => {
    try {
      const { state, assignedOrgId, search } = req.query;
      
      let filters = {
        state: state as string,
        assignedOrgId: assignedOrgId as string,
        search: search as string
      };

      if (req.ficheAccess.role === 'EMETTEUR') {
        filters.emitterId = req.ficheAccess.userId;
      } else if (req.ficheAccess.role === 'EVS_CS') {
        filters.assignedOrgId = req.ficheAccess.orgId;
      }

      const fiches = await storage.getAllFiches(filters);

      const fichesWithDetails = await Promise.all(
        fiches.map(async (fiche) => {
          const [emitter, assignedOrg] = await Promise.all([
            storage.getUser(fiche.emitterId),
            fiche.assignedOrgId ? storage.getOrganization(fiche.assignedOrgId) : null
          ]);

          const totalAmount = 0;

          // Assurer que les champs JSON sont correctement parsés.
          // Le service storage est censé le faire, mais c'est une sécurité.
          const referentData = typeof fiche.referentData === 'string' ? JSON.parse(fiche.referentData) : fiche.referentData;
          const familyDetailedData = typeof fiche.familyDetailedData === 'string' ? JSON.parse(fiche.familyDetailedData) : fiche.familyDetailedData;
          const childrenData = typeof fiche.childrenData === 'string' ? JSON.parse(fiche.childrenData) : fiche.childrenData;
          const workshopPropositions = typeof fiche.workshopPropositions === 'string' ? JSON.parse(fiche.workshopPropositions) : fiche.workshopPropositions;


          return {
            ...fiche,
            emitter,
            assignedOrg: assignedOrg ? {
              ...assignedOrg,
              contactName: assignedOrg.contactName,
              contactEmail: assignedOrg.contactEmail,
              contactPhone: assignedOrg.contactPhone
            } : null,
            totalAmount,
            referentData,
            familyDetailedData,
            childrenData,
            workshopPropositions
          };
        })
      );

      res.json(fichesWithDetails);
    } catch (error) {
      console.error('Get fiches error:', error);
      res.status(500).json({ message: 'Erreur interne du serveur' });
    }
  });

  app.get('/api/fiches/:id', requireAuth, requireFicheAccess, async (req, res) => {
    try {
      const { id } = req.params;
      const fiche = await storage.getFiche(id);
      
      if (!fiche) {
        return res.status(404).json({ message: 'Fiche non trouvée' });
      }

      if (req.ficheAccess.role === 'EVS_CS' && fiche.assignedOrgId !== req.ficheAccess.orgId) {
        return res.status(403).json({ message: 'Accès interdit' });
      }

      if (req.ficheAccess.role === 'EMETTEUR' && fiche.emitterId !== req.ficheAccess.userId) {
        return res.status(403).json({ message: 'Accès interdit' });
      }

      const [emitter, assignedOrg, comments] = await Promise.all([
        storage.getUser(fiche.emitterId),
        fiche.assignedOrgId ? storage.getOrganization(fiche.assignedOrgId) : null,
        storage.getComments(fiche.id)
      ]);

      const commentsWithAuthors = await Promise.all(
        comments.map(async (comment) => {
          const author = await storage.getUser(comment.authorId);
          return { ...comment, author };
        })
      );

      const ficheDetails = {
        ...fiche,
        emitter,
        assignedOrg: assignedOrg ? {
          ...assignedOrg,
          contactName: assignedOrg.contactName,
          contactEmail: assignedOrg.contactEmail,
          contactPhone: assignedOrg.contactPhone
        } : null,
        comments: commentsWithAuthors,
        // Assurer que les champs JSON sont correctement parsés.
        referentData: typeof fiche.referentData === 'string' ? JSON.parse(fiche.referentData) : fiche.referentData,
        familyDetailedData: typeof fiche.familyDetailedData === 'string' ? JSON.parse(fiche.familyDetailedData) : fiche.familyDetailedData,
        childrenData: typeof fiche.childrenData === 'string' ? JSON.parse(fiche.childrenData) : fiche.childrenData,
        workshopPropositions: typeof fiche.workshopPropositions === 'string' ? JSON.parse(fiche.workshopPropositions) : fiche.workshopPropositions,
        validTransitions: getValidTransitions(req.ficheAccess.role, fiche.state)
      };

      res.json(ficheDetails);
    } catch (error) {
      console.error('Get fiche detail error:', error);
      res.status(500).json({ message: 'Erreur interne du serveur' });
    }
  });

  app.post('/api/fiches', requireAuth, requireRole('ADMIN', 'EMETTEUR', 'RELATIONS_EVS'), validate(ficheCreationSchema), auditMiddleware('create', 'FicheNavette'), async (req, res) => {
    console.log('ROUTE: POST /api/fiches - Données validées:', req.validatedData);
    try {
      const {
        description,
        referentData,
        familyDetailedData,
        childrenData,
        workshopPropositions,
        familyConsent
      } = req.validatedData;


      const year = new Date().getFullYear();
      const existingFiches = await storage.getAllFiches();
      const count = existingFiches.filter(f => f.ref.startsWith(`FN-${year}`)).length + 1;
      const ref = `FN-${year}-${count.toString().padStart(3, '0')}`;

      const ficheData: NewFiche = {
        ref,
        emitterId: req.user.userId,
        description,
        state: 'DRAFT',
        referentData: referentData || null,
        familyDetailedData: familyDetailedData || null,
        childrenData: childrenData || null,
        workshopPropositions: workshopPropositions || null,
        familyConsent: familyConsent || false
      };

      const fiche = await storage.createFiche(ficheData);

      res.status(201).json(fiche);
    } catch (error) {
      console.error('Create fiche error:', error);
      res.status(500).json({ message: 'Erreur interne du serveur' });
    }
  });

  app.patch('/api/fiches/:id', requireAuth, requireFicheAccess, validate(ficheUpdateSchema), auditMiddleware('update', 'FicheNavette'), async (req, res) => {
    console.log('ROUTE: PATCH /api/fiches/:id - Données validées:', req.validatedData);
    try {
      const { id } = req.params;
      const fiche = await storage.getFiche(id);
      
      if (!fiche) {
        return res.status(404).json({ message: 'Fiche non trouvée' });
      }

      if (req.ficheAccess.role === 'EMETTEUR' && fiche.emitterId !== req.ficheAccess.userId) {
        return res.status(403).json({ message: 'Accès interdit' });
      }

      if (req.ficheAccess.role === 'EMETTEUR' && fiche.state !== 'DRAFT') {
        return res.status(403).json({ message: 'Modification interdite - Fiche déjà envoyée' });
      }
      
      const updatedFiche = await storage.updateFiche(id, req.validatedData);
      res.json(updatedFiche);
    } catch (error) {
      console.error('Update fiche error:', error);
      res.status(500).json({ message: 'Erreur interne du serveur' });
    }
  });

  app.post('/api/fiches/:id/transition', requireAuth, requireRole('ADMIN', 'EMETTEUR', 'RELATIONS_EVS', 'CD', 'EVS_CS'), requireFicheAccess, auditMiddleware('transition', 'FicheNavette'), async (req, res) => {
    try {
      const { id } = req.params;
      const { newState, metadata } = req.body;

      const updatedFiche = await transitionFicheState(id, newState, req.user.userId, metadata);
      res.json(updatedFiche);
    } catch (error) {
      console.error('Transition error:', error);
      res.status(400).json({ message: error.message });
    }
  });

  app.post('/api/fiches/:id/assign', requireAuth, requireRole('RELATIONS_EVS'), validate(assignmentSchema), auditMiddleware('assign', 'FicheNavette'), async (req, res) => {
    try {
      const { id } = req.params;
      const { assignedOrgId } = req.validatedData;

      const fiche = await storage.getFiche(id);
      if (!fiche) {
        return res.status(404).json({ message: 'Fiche non trouvée' });
      }

      if (fiche.state !== 'SUBMITTED_TO_FEVES') {
        return res.status(400).json({ message: 'Impossible d\'affecter cette fiche dans son état actuel' });
      }

      const updatedFiche = await storage.updateFiche(id, { assignedOrgId });
      await transitionFicheState(id, 'ASSIGNED_EVS', req.user.userId, { assignedOrgId });

      res.json(updatedFiche);
    } catch (error) {
      console.error('Assignment error:', error);
      res.status(500).json({ message: 'Erreur interne du serveur' });
    }
  });

  app.delete('/api/fiches/:id', requireAuth, requireRole('ADMIN'), auditMiddleware('delete', 'FicheNavette'), async (req, res) => {
    try {
      const { id } = req.params;
      
      const fiche = await storage.getFiche(id);
      if (!fiche) {
        return res.status(404).json({ message: 'Fiche non trouvée' });
      }

      await storage.deleteFiche(id);
      res.json({ message: 'Fiche supprimée avec succès' });
    } catch (error) {
      console.error('Delete fiche error:', error);
      res.status(500).json({ message: 'Erreur interne du serveur' });
    }
  });

  // Comments
  app.get('/api/fiches/:id/comments', requireAuth, requireFicheAccess, async (req, res) => {
    try {
      const { id } = req.params;
      const comments = await storage.getComments(id);
      
      const commentsWithAuthors = await Promise.all(
        comments.map(async (comment) => {
          const author = await storage.getUser(comment.authorId);
          return { ...comment, author };
        })
      );

      res.json(commentsWithAuthors);
    } catch (error) {
      console.error('Get comments error:', error);
      res.status(500).json({ message: 'Erreur interne du serveur' });
    }
  });

  app.post('/api/fiches/:id/comments', requireAuth, requireFicheAccess, validate(commentSchema), auditMiddleware('comment', 'FicheNavette'), async (req, res) => {
    try {
      const { id } = req.params;
      const { content } = req.validatedData;

      const comment = await storage.createComment({
        ficheId: id,
        authorId: req.user.userId,
        content
      });

      const author = await storage.getUser(comment.authorId);
      res.status(201).json({ ...comment, author });
    } catch (error) {
      console.error('Create comment error:', error);
      res.status(500).json({ message: 'Erreur interne du serveur' });
    }
  });

  // File uploads
  app.post('/api/uploads', requireAuth, upload.single('file'), async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ message: 'Aucun fichier fourni' });
      }

      const fileUrl = `/uploads/${req.file.filename}`;
      
      res.json({
        url: fileUrl,
        name: req.file.originalname,
        mime: req.file.mimetype,
        size: req.file.size
      });
    } catch (error) {
      console.error('Upload error:', error);
      res.status(500).json({ message: 'Erreur lors du téléchargement' });
    }
  });

  // Serve uploaded files
  app.get('/uploads/:filename', (req, res) => {
    const { filename } = req.params;
    const filePath = path.join(uploadsDir, filename);
    
    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ message: 'Fichier non trouvé' });
    }

    res.sendFile(filePath);
  });

  // Reference data routes

  // EPCIs routes
  app.get('/api/epcis', requireAuth, async (req, res) => {
    try {
      const epcis = await storage.getAllEpcis();
      res.json(epcis);
    } catch (error) {
      console.error('Get EPCIs error:', error);
      res.status(500).json({ message: 'Erreur interne du serveur' });
    }
  });

  app.get('/api/epcis/:id/organizations', requireAuth, async (req, res) => {
    try {
      const { id } = req.params;
      const organizations = await storage.getOrganizationsByEpci(id);
      res.json(organizations);
    } catch (error) {
      console.error('Get organizations by EPCI error:', error);
      res.status(500).json({ message: 'Erreur interne du serveur' });
    }
  });

  app.get('/api/organizations/by-epci/:epciId', requireAuth, async (req, res) => {
    try {
      const { epciId } = req.params;
      const orgs = await storage.getOrganizationsByEpci(epciId);
      res.json(orgs);
    } catch (error) {
      console.error('Erreur lors de la récupération des organisations par EPCI :', error);
      res.status(500).json({ message: 'Erreur interne du serveur lors de la récupération des organisations par EPCI.' });
    }
  });

  app.get('/api/organizations', requireAuth, async (req, res) => {
    try {
      const organizations = await storage.getAllOrganizations();
      res.json(organizations.map(org => ({
        ...org,
        contactName: org.contactName,
        contactEmail: org.contactEmail,
        contactPhone: org.contactPhone
      })));
    } catch (error) {
      console.error('Get organizations error:', error);
      res.status(500).json({ message: 'Erreur interne du serveur' });
    }
  });

  app.get('/api/workshops', requireAuth, async (req, res) => {
    try {
      const { objectiveId } = req.query;
      let workshops;
      
      if (objectiveId) {
        workshops = await storage.getWorkshopsByObjective(objectiveId as string);
      } else {
        workshops = await storage.getAllWorkshops();
      }

      const workshopsWithObjectives = await Promise.all(
        workshops.map(async (workshop) => {
          const objective = await storage.getWorkshopObjective(workshop.objectiveId);
          return { ...workshop, objective };
        })
      );

      res.json(workshopsWithObjectives);
    } catch (error) {
      console.error('Get workshops error:', error);
      res.status(500).json({ message: 'Erreur interne du serveur' });
    }
  });

  app.get('/api/objectives', requireAuth, async (req, res) => {
    try {
      const objectives = await storage.getAllWorkshopObjectives();
      res.json(objectives);
    } catch (error) {
      console.error('Get objectives error:', error);
      res.status(500).json({ message: 'Erreur interne du serveur' });
    }
  });

  // Admin routes
  app.post('/api/admin/organizations', requireAuth, adminOnly, validate(organizationSchema), auditMiddleware('create', 'Organization'), async (req, res) => {
    console.log('ROUTE: POST /api/admin/organizations - Données validées:', req.validatedData);
    try {
      const newOrganization = await storage.createOrganization(req.validatedData as NewOrganization);
      res.status(201).json(newOrganization);
    } catch (error) {
      if (error instanceof ConflictError) {
        return res.status(409).json({ message: error.message });
      }
      console.error('Create organization error:', error);
      res.status(500).json({ message: 'Erreur interne du serveur lors de la création de l\'organisation' });
    }
  });

  app.get('/api/admin/users', requireAuth, requireRole('ADMIN'), async (req, res) => {
    try {
      const users = await storage.getAllUsers();
      res.json(users);
    } catch (error) {
      console.error('Get users error:', error);
      res.status(500).json({ message: 'Erreur interne du serveur' });
    }
  });
  
  // New PATCH route for updating an organization by ID
  app.patch('/api/admin/organizations/:id', requireAuth, adminOnly, validate(organizationSchema.partial()), auditMiddleware('update', 'Organization'), async (req, res) => {
    console.log('ROUTE: PATCH /api/admin/organizations/:id - Données validées:', req.validatedData);
    try {
      const { id } = req.params;
      // req.validatedData contient les données validées du formulaire, y compris les champs de contact.
      const updatedOrganization = await storage.updateOrganization(id, req.validatedData);
      if (!updatedOrganization) {
        return res.status(404).json({ message: 'Organisation non trouvée' });
      }
      res.json(updatedOrganization);
    } catch (error) {
      console.error('Update organization error:', error);
      res.status(500).json({ message: 'Erreur interne du serveur lors de la mise à jour de l\'organisation' });
    }
  });
  
  // New DELETE route for deleting an organization by ID
  app.delete('/api/admin/organizations/:id', requireAuth, adminOnly, auditMiddleware('delete', 'Organization'), async (req, res) => {
    try {
      const { id } = req.params;
      const deleted = await storage.deleteOrganization(id);
      if (!deleted) {
        return res.status(404).json({ message: 'Organisation non trouvée' });
      }
      res.json({ message: 'Organisation supprimée avec succès' });
    } catch (error) {
      console.error('Delete organization error:', error);
      res.status(500).json({ message: 'Erreur interne du serveur' });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
