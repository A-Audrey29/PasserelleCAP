import nodemailer from 'nodemailer';
import { promises as fs } from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

// --- Définition de __dirname compatible avec les modules ES ---
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
// --- Fin de la définition ---

// Interfaces pour les données dynamiques des e-mails
interface FicheData {
  id: string;
  ref: string;
}

interface UserData {
  firstName: string;
  lastName: string;
}

interface OrgData {
  name: string;
  contactEmail: string;
}

class EmailService {
  private transporter: nodemailer.Transporter;

  constructor() {
    let transportOptions: nodemailer.TransportOptions;

    // Logique pour basculer entre la configuration de développement (MailHog) et de production.
    if (process.env.NODE_ENV === 'development') {
      // --- Configuration pour MailHog en développement ---
      console.log('[mail] Using MailHog for development email capture.');
      transportOptions = {
        host: 'localhost',
        port: 1025,
        secure: false, // MailHog n'utilise pas TLS
        // Pas d'authentification nécessaire pour MailHog
      };
    } else {
      // --- Configuration pour la production (comportement actuel) ---
      const host = process.env.SMTP_HOST || 'smtp.ethereal.email';
      const port = Number(process.env.SMTP_PORT ?? 587);
      const user = process.env.SMTP_USER || process.env.SMTP_USERNAME;
      const pass = process.env.SMTP_PASS || process.env.SMTP_PASSWORD;

      transportOptions = {
        host,
        port,
        secure: port === 465,
        auth: user && pass ? { user, pass } : undefined,
        connectionTimeout: 10000,
        greetingTimeout: 10000,
        socketTimeout: 15000,
      };
    }

    this.transporter = nodemailer.createTransport(transportOptions);

    // La vérification de la connexion reste utile dans les deux cas.
    this.transporter.verify().then(
      () => console.log(`[mail] SMTP connection verified successfully.`),
      (err) => console.warn('[mail] SMTP verify failed:', err?.message ?? err)
    );
  }

  // --- Fonctions de Notification Publiques ---

  /**
   * Notification de soumission d'une fiche au CD
   */
  async sendFicheSubmittedToCdNotification({ fiche, emitter, recipients }: { fiche: FicheData, emitter: UserData, recipients: UserData[] }) {
    const templateName = 'fiche-submitted-to-cd';
    const data = {
      ficheRef: fiche.ref,
      emitterName: `${emitter.firstName} ${emitter.lastName}`,
      lienFiche: this.getFicheLink(fiche.id),
    };
    const recipientEmails = recipients.map(r => r.email).filter(Boolean) as string[];

    return this.sendEmailFromTemplate(templateName, data, recipientEmails);
  }

  /**
   * Notification de validation par le CD et de transmission à FEVES
   */
  async sendFicheValidatedByCdNotification({ fiche, validator, recipients }: { fiche: FicheData, validator: UserData, recipients: UserData[] }) {
    const templateName = 'fiche-validated-by-cd';
    const data = {
      ficheRef: fiche.ref,
      validatorName: `${validator.firstName} ${validator.lastName}`,
      lienFiche: this.getFicheLink(fiche.id),
    };
    const recipientEmails = recipients.map(r => r.email).filter(Boolean) as string[];

    return this.sendEmailFromTemplate(templateName, data, recipientEmails);
  }

  /**
   * Notification d'assignation à un EVS
   */
  async sendEvsAssignmentNotification({ fiche, assignedOrg }: { fiche: FicheData, assignedOrg: OrgData }) {
    if (!assignedOrg.contactEmail) return { success: false, error: 'No contact email for organization' };

    const templateName = 'fiche-assigned-to-evs';
    const data = {
      ficheRef: fiche.ref,
      orgName: assignedOrg.name,
      lienFiche: this.getFicheLink(fiche.id),
    };

    return this.sendEmailFromTemplate(templateName, data, [assignedOrg.contactEmail]);
  }

  /**
   * Notification de refus d'une fiche par le CD
   */
  async sendFicheRejectedByCdNotification({ fiche, recipient, rejectionReason }: { fiche: FicheData, recipient: UserData, rejectionReason: string }) {
    const templateName = 'fiche-rejected-by-cd';
    const data = {
      ficheRef: fiche.ref,
      rejectionReason: rejectionReason || 'Aucun motif spécifié',
      ficheLink: this.getFicheLink(fiche.id),
    };
    if (!recipient.email) return { success: false, error: 'No email for recipient' };

    return this.sendEmailFromTemplate(templateName, data, [recipient.email]);
  }

  /**
   * Notification de signature du contrat (pour le CD)
   */
  async sendContractSignedNotification({ fiche, recipients }: { fiche: FicheData, recipients: UserData[] }) {
    const templateName = 'contract-signed';
    const data = {
      ficheRef: fiche.ref,
      ficheLink: this.getFicheLink(fiche.id),
    };
    const recipientEmails = recipients.map(r => r.email).filter(Boolean) as string[];

    return this.sendEmailFromTemplate(templateName, data, recipientEmails);
  }

  /**
   * Notification d'activité terminée (pour FEVES)
   */
  async sendActivityDoneNotification({ fiche, recipients }: { fiche: FicheData, recipients: UserData[] }) {
    const templateName = 'activity-done';
    const data = {
      ficheRef: fiche.ref,
      ficheLink: this.getFicheLink(fiche.id),
    };
    const recipientEmails = recipients.map(r => r.email).filter(Boolean) as string[];

    return this.sendEmailFromTemplate(templateName, data, recipientEmails);
  }

  /**
   * Notification de contrôle terrain validé (pour le CD)
   */
  async sendFieldCheckDoneToCdNotification({ fiche, recipients }: { fiche: FicheData, recipients: UserData[] }) {
    const templateName = 'fiche-field-check-done-to-cd';
    const data = {
      ficheRef: fiche.ref,
      ficheLink: this.getFicheLink(fiche.id),
    };
    const recipientEmails = recipients.map(r => r.email).filter(Boolean) as string[];

    return this.sendEmailFromTemplate(templateName, data, recipientEmails);
  }

  /**
   * Notification de contrôle terrain validé (pour FEVES)
   */
  async sendFieldCheckDoneToFevesNotification({ fiche, recipients }: { fiche: FicheData, recipients: UserData[] }) {
    const templateName = 'fiche-field-check-done-to-feves';
    const data = {
      ficheRef: fiche.ref,
      ficheLink: this.getFicheLink(fiche.id),
    };
    const recipientEmails = recipients.map(r => r.email).filter(Boolean) as string[];

    return this.sendEmailFromTemplate(templateName, data, recipientEmails);
  }

  // --- Méthodes Privées de Gestion des Modèles et de l'Envoi ---

  /**
   * Orchestrateur principal pour l'envoi basé sur un modèle.
   * @param templateName Le nom du dossier du modèle.
   * @param data Les données dynamiques à injecter.
   * @param recipients La liste des adresses e-mail des destinataires.
   */
  private async sendEmailFromTemplate(templateName: string, data: Record<string, any>, recipients: string[]) {
    if (recipients.length === 0) {
      console.log(`[Notification] No recipients for template ${templateName}, skipping email.`);
      return { success: true, message: 'No recipients' };
    }

    try {
      // 1. Récupérer le contenu brut du modèle
      const template = await this.getTemplateContent(templateName);

      // 2. Injecter les données dynamiques dans le contenu
      const subject = this.renderTemplate(template.subject, data);
      const html = this.renderTemplate(template.html, data);
      const text = this.renderTemplate(template.text, data);

      // 3. Envoyer l'e-mail via le transporteur
      return await this.dispatchEmail(recipients, subject, text, html);
    } catch (error: any) {
      console.error(`[Email Service] Failed to send email for template ${templateName}:`, error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Lit les fichiers d'un modèle (sujet, html, texte).
   * @private
   */
  private async getTemplateContent(templateName: string): Promise<{ subject: string; html: string; text: string }> {
    const templatePath = path.join(__dirname, '..', '..', 'templates', templateName); // Chemin corrigé
    try {
      const subject = await fs.readFile(path.join(templatePath, 'subject.txt'), 'utf-8');
      const html = await fs.readFile(path.join(templatePath, 'body.html'), 'utf-8');
      const text = await fs.readFile(path.join(templatePath, 'body.txt'), 'utf-8');
      return { subject, html, text };
    } catch (error) {
      console.error(`[Email Template] Error reading template files for '${templateName}':`, error);
      throw new Error(`Template '${templateName}' not found or unreadable.`);
    }
  }

  /**
   * Remplace les placeholders (ex: {{key}}) dans une chaîne de caractères.
   * @private
   */
  private renderTemplate(templateString: string, data: Record<string, any>): string {
    let rendered = templateString;
    for (const key in data) {
      // Utilise une expression régulière globale pour remplacer toutes les occurrences
      const regex = new RegExp(`{{${key}}}`, 'g');
      rendered = rendered.replace(regex, data[key]);
    }
    return rendered;
  }

  /**
   * Fonction de bas niveau pour l'envoi effectif de l'e-mail.
   * @private
   */
  private async dispatchEmail(to: string[], subject: string, text: string, html: string) {
    const mailOptions: nodemailer.SendMailOptions = {
      from: {
        name: 'Passerelle CAP - FEVES',
        address: process.env.SMTP_FROM_EMAIL || process.env.SMTP_FROM || process.env.SMTP_USER || process.env.SMTP_USERNAME || '',
      },
      to: to.join(', '),
      subject,
      text,
      html,
    };

    const result = await this.transporter.sendMail(mailOptions);
    console.log(`[Email Dispatch] Notification '${subject}' sent successfully:`, result.messageId);
    
    const preview = nodemailer.getTestMessageUrl(result);
    if (preview) console.log('[Email Dispatch] Preview URL:', preview);
    
    return { success: true, messageId: result.messageId };
  }

  /**
   * Construit le lien absolu vers une fiche.
   * @private
   */
  private getFicheLink(ficheId: string): string {
    const baseUrl = process.env.APP_BASE_URL || 'http://localhost:5173';
    return `${baseUrl}/fiches/${ficheId}`;
  }
}

// Exporte une instance unique (singleton) du service
export default new EmailService();