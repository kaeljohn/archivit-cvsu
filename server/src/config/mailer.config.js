const nodemailer = require('nodemailer');
const { env } = require('./env.config');

let transporter = null;

/**
 * Returns a cached Nodemailer SMTP transporter for @cvsu.edu.ph OTP/notifications.
 * @returns {import('nodemailer').Transporter}
 */
function getMailerTransporter() {
  if (transporter) {
    return transporter;
  }

  transporter = nodemailer.createTransport({
    host: env.SMTP_HOST,
    port: env.SMTP_PORT,
    secure: env.SMTP_PORT === 465,
    auth:
      env.SMTP_USER && env.SMTP_PASS
        ? { user: env.SMTP_USER, pass: env.SMTP_PASS }
        : undefined,
  });

  return transporter;
}

module.exports = { getMailerTransporter };
