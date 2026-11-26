const { env } = require('../config/env.config');
const { getMailerTransporter } = require('../config/mailer.config');

/**
 * Dispatches a 6-digit @cvsu.edu.ph verification OTP email.
 * Falls back to console logging in development when SMTP credentials are absent.
 */
async function sendVerificationOtpEmail({ to, fullName, otp }) {
  if (env.OFFLINE_MODE || !env.SMTP_USER || !env.SMTP_PASS) {
    if (env.NODE_ENV !== 'test') {
      const modeTag = env.OFFLINE_MODE ? 'OFFLINE' : 'DEV';
      console.log(`[EmailService:${modeTag}] Verification OTP for ${to}: ${otp}`);
    }
    return { mocked: true, offline: env.OFFLINE_MODE };
  }

  const transporter = getMailerTransporter();
  return transporter.sendMail({
    from: `"ArchivIT CvSU" <${env.SMTP_USER}>`,
    to,
    subject: 'ArchivIT CvSU — Verify Your @cvsu.edu.ph Account',
    text: `Hello ${fullName},\n\nYour ArchivIT verification OTP is: ${otp}\nThis code expires in 15 minutes.\n`,
    html: `<p>Hello <strong>${fullName}</strong>,</p><p>Your ArchivIT verification OTP is: <strong style="font-size:18px;">${otp}</strong></p><p>This code expires in 15 minutes.</p>`,
  });
}

/**
 * Notifies an author or coordinator of a new manuscript access request.
 */
async function sendAccessRequestNotification({ to, capstoneTitle, requesterName, purpose }) {
  if (env.OFFLINE_MODE || !env.SMTP_USER || !env.SMTP_PASS) {
    if (env.NODE_ENV !== 'test') {
      const modeTag = env.OFFLINE_MODE ? 'OFFLINE' : 'DEV';
      console.log(
        `[EmailService:${modeTag}] Access request notification to ${to} for "${capstoneTitle}" by ${requesterName}`
      );
    }
    return { mocked: true, offline: env.OFFLINE_MODE };
  }

  const transporter = getMailerTransporter();
  return transporter.sendMail({
    from: `"ArchivIT CvSU" <${env.SMTP_USER}>`,
    to,
    subject: `ArchivIT — Manuscript Access Request for "${capstoneTitle}"`,
    text: `${requesterName} requested access to "${capstoneTitle}".\nPurpose: ${purpose}\nSign in to ArchivIT to approve or reject this request.`,
  });
}

module.exports = {
  sendVerificationOtpEmail,
  sendAccessRequestNotification,
};
