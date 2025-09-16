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
  // Enveloppé dans un try/catch pour garantir que l'API répond succès
  // même si l'envoi d'e-mail échoue.
  try {
    const actor = user; // L'utilisateur qui a déclenché la transition

    switch (newState) {
      case 'DRAFT': {
        // Gère le cas d'un refus par le CD, retournant la fiche à l'émetteur.
        if (fiche.state === 'SUBMITTED_TO_CD') {
          const recipient = await storage.getUser(updatedFiche.emitterId);
          if (recipient) {
            await emailService.sendFicheRejectedByCdNotification({
              fiche: updatedFiche,
              recipient: recipient,
              rejectionReason: metadata.rejectionReason || 'Non spécifié'
            });
          }
        }
        break;
      }

      case 'SUBMITTED_TO_CD': {
        // Notifier tous les utilisateurs avec le rôle 'CD'
        const recipients = await storage.getUsersByRole('CD');
        await emailService.sendFicheSubmittedToCdNotification({ 
          fiche: updatedFiche, 
          emitter: actor, 
          recipients 
        });
        break;
      }

      case 'SUBMITTED_TO_FEVES': {
        // Notifier les gestionnaires FEVES (SUIVI_PROJETS, RELATIONS_EVS)
        const fevesUsers = await storage.getUsersByRole('SUIVI_PROJETS');
        const relEvsUsers = await storage.getUsersByRole('RELATIONS_EVS');
        const recipients = [...fevesUsers, ...relEvsUsers];
        await emailService.sendFicheValidatedByCdNotification({ 
          fiche: updatedFiche, 
          validator: actor, 
          recipients 
        });
        break;
      }

      case 'ASSIGNED_EVS': {
        // Notifier l'organisation EVS/CS qui a été assignée
        if (metadata.assignedOrgId) {
          const assignedOrg = await storage.getOrganization(metadata.assignedOrgId);
          if (assignedOrg) {
            await emailService.sendEvsAssignmentNotification({
              fiche: updatedFiche,
              assignedOrg: assignedOrg,
            });
          }
        }
        break;
      }

      case 'CONTRACT_SIGNED': {
        // Notifier le CD que le contrat est signé pour initier le paiement
        const recipients = await storage.getUsersByRole('CD');
        await emailService.sendContractSignedNotification({ 
          fiche: updatedFiche, 
          recipients 
        });
        break;
      }

      case 'ACTIVITY_DONE': {
        // Notifier FEVES que l'activité est terminée pour planifier le contrôle
        const recipients = await storage.getUsersByRole('RELATIONS_EVS');
        await emailService.sendActivityDoneNotification({ 
          fiche: updatedFiche, 
          recipients 
        });
        break;
      }

      case 'FIELD_CHECK_DONE': {
        // Notifier le CD pour le paiement final ET FEVES pour la clôture
        const cdRecipients = await storage.getUsersByRole('CD');
        await emailService.sendFieldCheckDoneToCdNotification({ 
          fiche: updatedFiche, 
          recipients: cdRecipients 
        });

        const fevesRecipients = await storage.getUsersByRole('RELATIONS_EVS');
        await emailService.sendFieldCheckDoneToFevesNotification({ 
          fiche: updatedFiche, 
          recipients: fevesRecipients 
        });
        break;
      }

      // TODO: Implémenter les notifications pour les autres transitions (ex: ACCEPTED_EVS)
    }
  } catch (error) {
    // Enregistrer l'erreur pour le débogage, sans interrompre le flux principal.
    console.error(`[Notification Orchestrator] Failed to send email for transition to ${newState} on fiche ${ficheId}:`, error);
  }
  // --- Fin de l'Orchestration ---

  return updatedFiche;
}

export function getValidTransitions(userRole, currentState) {
  const allowedTransitions = STATE_TRANSITIONS[userRole];
  return allowedTransitions?.[currentState] || [];
}
