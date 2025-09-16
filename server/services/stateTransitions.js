import { storage } from '../storage.ts';
import { logAction } from './auditLogger.js';
import emailService from './emailService.ts';

// Define valid state transitions by role
const STATE_TRANSITIONS = {
  EMETTEUR: {
    DRAFT: ['SUBMITTED_TO_CD']
  },
  CD: {
    SUBMITTED_TO_CD: ['SUBMITTED_TO_FEVES', 'ARCHIVED', 'DRAFT']
  },
  RELATIONS_EVS: {
    SUBMITTED_TO_FEVES: ['ASSIGNED_EVS'],
    ACCEPTED_EVS: ['CONTRACT_SIGNED', 'ARCHIVED'],
    CONTRACT_SIGNED: ['ACTIVITY_DONE'],
    ACTIVITY_DONE: ['FIELD_CHECK_SCHEDULED'],
    FIELD_CHECK_SCHEDULED: ['FIELD_CHECK_DONE'],
    FIELD_CHECK_DONE: ['CLOSED'],
    CLOSED: ['ARCHIVED']
  },
  EVS_CS: {
    ASSIGNED_EVS: ['ACCEPTED_EVS', 'SUBMITTED_TO_FEVES'],
    CONTRACT_SIGNED: ['FIELD_CHECK_SCHEDULED']
  }
};

export function canTransition(userRole, currentState, newState) {
  if (userRole === 'ADMIN') {
    return true;
  }
  const allowedTransitions = STATE_TRANSITIONS[userRole];
  if (!allowedTransitions) return false;
  const validNextStates = allowedTransitions[currentState];
  return validNextStates?.includes(newState) || false;
}

export async function transitionFicheState(ficheId, newState, userId, metadata = {}) {
  const fiche = await storage.getFiche(ficheId);
  if (!fiche) {
    throw new Error('Fiche not found');
  }

  const user = await storage.getUser(userId);
  if (!user) {
    throw new Error('User not found');
  }

  if (!canTransition(user.role, fiche.state, newState)) {
    throw new Error(`Transition from ${fiche.state} to ${newState} not allowed for role ${user.role}`);
  }

  const updatedFiche = await storage.updateFiche(ficheId, { state: newState, ...metadata });

  await logAction(userId, 'state_transition', 'FicheNavette', ficheId, {
    oldState: fiche.state,
    newState: newState,
    ...metadata
  });

  // --- Orchestration des Notifications par E-mail ---
  // Encapsulé dans un try/catch pour ne pas bloquer la transition en cas d'échec de l'envoi.
  try {
    const actor = user; // L'utilisateur qui effectue l'action

    switch (newState) {
      case 'SUBMITTED_TO_CD': {
        // Notifier tous les utilisateurs avec le rôle 'CD'
        const recipients = await storage.getUsersByRole('CD');
        if (recipients.length > 0) {
          await emailService.sendFicheSubmittedToCdNotification({ 
            fiche: updatedFiche, 
            emitter: actor, 
            recipients 
          });
        }
        break;
      }

      case 'SUBMITTED_TO_FEVES': {
        // Notifier les gestionnaires FEVES (SUIVI_PROJETS, RELATIONS_EVS)
        const fevesUsers = await storage.getUsersByRole('SUIVI_PROJETS');
        const relEvsUsers = await storage.getUsersByRole('RELATIONS_EVS');
        const recipients = [...fevesUsers, ...relEvsUsers];
        if (recipients.length > 0) {
          await emailService.sendFicheValidatedByCdNotification({ 
            fiche: updatedFiche, 
            validator: actor, 
            recipients 
          });
        }
        break;
      }

      case 'ASSIGNED_EVS': {
        // Notifier l'organisation EVS/CS qui a été assignée
        if (metadata.assignedOrgId) {
          const assignedOrg = await storage.getOrganization(metadata.assignedOrgId);
          if (assignedOrg && assignedOrg.contactEmail) {
            await emailService.sendEvsAssignmentNotification({
              contactEmail: assignedOrg.contactEmail,
              contactName: assignedOrg.contactName,
              orgName: assignedOrg.name,
              ficheId: updatedFiche.id,
            });
          }
        }
        break;
      }

      // TODO: Ajouter d'autres cas de notification ici (ex: ACCEPTED_EVS, EVS_REJECTED)
    }
  } catch (error) {
    // Enregistrer l'erreur sans interrompre le flux principal
    console.error(`[Notification System] Failed to send email for transition to ${newState} on fiche ${ficheId}:`, error);
  }
  // --- Fin de l'Orchestration ---

  return updatedFiche;
}

export function getValidTransitions(userRole, currentState) {
  const allowedTransitions = STATE_TRANSITIONS[userRole];
  return allowedTransitions?.[currentState] || [];
}