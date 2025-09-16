import nodemailer from 'nodemailer';

class EmailService {
  private transporter: nodemailer.Transporter;

  constructor() {
    // ⬇️ CHANGEMENT : on lit la config SMTP depuis le .env
    // (au lieu d’avoir l’hôte et les identifiants codés en dur pour o2switch)
    const host = process.env.SMTP_HOST || 'smtp.ethereal.email';
    const port = Number(process.env.SMTP_PORT ?? 587);
    const user = process.env.SMTP_USER || process.env.SMTP_USERNAME;   // compatibilité
    const pass = process.env.SMTP_PASS || process.env.SMTP_PASSWORD;   // compatibilité

    this.transporter = nodemailer.createTransport({
      host,
      port,
      secure: port === 465, // ⬇️ CHANGEMENT : secure auto si port 465
      auth: user && pass ? { user, pass } : undefined, // ⬇️ CHANGEMENT : lecture user/pass du .env
      connectionTimeout: 10000, // ⬇️ CHANGEMENT : timeouts simplifiés
      greetingTimeout: 10000,
      socketTimeout: 15000,
    });

    // ⬇️ CHANGEMENT : log plus simple, ne bloque pas si erreur
    this.transporter.verify().then(
      () => console.log(`[mail] SMTP OK → ${host}:${port}`),
      (err) => console.warn('[mail] SMTP verify failed:', err?.message ?? err)
    );
  }

  /**
   * Envoi d’un email pour l’assignation EVS
   */
  async sendEvsAssignmentNotification({
    contactEmail,
    contactName,
    orgName,
    ficheId,
  }: {
    contactEmail: string;
    contactName?: string;
    orgName?: string;
    ficheId: string;
  }) {
    const mailOptions: nodemailer.SendMailOptions = {
      from: {
        name: 'Passerelle CAP - FEVES',
        // ⬇️ CHANGEMENT : l’adresse expéditeur vient du .env si dispo
        address:
          process.env.SMTP_FROM_EMAIL ||
          process.env.SMTP_FROM ||
          process.env.SMTP_USER ||
          process.env.SMTP_USERNAME ||
          '',
      },
      to: contactEmail,
      subject: 'Nouvelle fiche CAP assignée',
      text: `Bonjour ${contactName || 'cher partenaire'}, ... (texte brut)`,
      html: `<div>Bonjour ${contactName || 'cher partenaire'}, ... (HTML)</div>`,
    };

    try {
      const result = await this.transporter.sendMail(mailOptions);
      console.log('EVS Assignment email sent successfully:', result.messageId);

      // ⬇️ CHANGEMENT : pour Ethereal → afficher le lien de prévisualisation
      const preview = nodemailer.getTestMessageUrl(result);
      if (preview) console.log('Preview URL:', preview);

      return { success: true, messageId: result.messageId };
    } catch (error: any) {
      console.error('Failed to send EVS Assignment email:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Notification de soumission d'une fiche au CD
   */
  async sendFicheSubmittedToCdNotification({ fiche, emitter, recipients }) {
    const subject = `Nouvelle fiche à valider : ${fiche.ref}`;
    const html = `
      <p>Bonjour,</p>
      <p>La fiche navette <strong>${fiche.ref}</strong> a été soumise pour validation par <strong>${emitter.firstName} ${emitter.lastName}</strong>.</p>
      <p>Vous pouvez la consulter sur la plateforme.</p>
    `;
    const text = `Bonjour, La fiche navette ${fiche.ref} a été soumise pour validation par ${emitter.firstName} ${emitter.lastName}. Vous pouvez la consulter sur la plateforme.`;

    return this.sendGenericNotification(recipients.map(r => r.email), subject, text, html);
  }

  /**
   * Notification de validation par le CD et de transmission à FEVES
   */
  async sendFicheValidatedByCdNotification({ fiche, validator, recipients }) {
    const subject = `Fiche validée et transmise : ${fiche.ref}`;
    const html = `
      <p>Bonjour,</p>
      <p>La fiche navette <strong>${fiche.ref}</strong> a été validée par <strong>${validator.firstName} ${validator.lastName}</strong> (CD) et est maintenant en attente d'assignation.</p>
      <p>Vous pouvez la consulter sur la plateforme.</p>
    `;
    const text = `Bonjour, La fiche navette ${fiche.ref} a été validée par ${validator.firstName} ${validator.lastName} (CD) et est maintenant en attente d'assignation. Vous pouvez la consulter sur la plateforme.`;

    return this.sendGenericNotification(recipients.map(r => r.email), subject, text, html);
  }

  /**
   * Wrapper générique pour l'envoi de notifications
   */
  private async sendGenericNotification(to: string[], subject: string, text: string, html: string) {
    const mailOptions: nodemailer.SendMailOptions = {
      from: {
        name: 'Passerelle CAP - FEVES',
        address:
          process.env.SMTP_FROM_EMAIL ||
          process.env.SMTP_FROM ||
          process.env.SMTP_USER ||
          process.env.SMTP_USERNAME ||
          '',
      },
      to: to.join(', '),
      subject,
      text,
      html,
    };

    try {
      const result = await this.transporter.sendMail(mailOptions);
      console.log(`Notification email sent successfully: ${subject}`, result.messageId);
      const preview = nodemailer.getTestMessageUrl(result);
      if (preview) console.log('Preview URL:', preview);
      return { success: true, messageId: result.messageId };
    } catch (error: any) {
      console.error(`Failed to send notification email: ${subject}`, error);
      return { success: false, error: error.message };
    }
  }

  // ⚠️ Les autres méthodes (sendEmitterReturnNotification, etc.)
  // peuvent rester identiques → juste vérifier qu’elles utilisent le "from" basé sur process.env
}

// Export singleton instance
export default new EmailService();
