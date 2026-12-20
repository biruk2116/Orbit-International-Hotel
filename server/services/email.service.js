const nodemailer = require('nodemailer');
const env = require('../config/env');

let transporter = null;
if (env.smtp.host && env.smtp.user && env.smtp.pass) {
  transporter = nodemailer.createTransport({
    host: env.smtp.host,
    port: env.smtp.port,
    secure: env.smtp.port === 465,
    auth: {
      user: env.smtp.user,
      pass: env.smtp.pass,
    },
  });
}

const sendEmail = async ({ to, subject, html }) => {
  if (!transporter) {
    return { skipped: true, reason: 'SMTP not configured' };
  }
  return transporter.sendMail({
    from: env.smtp.from,
    to,
    subject,
    html,
  });
};

module.exports = { sendEmail };
