
import nodemailer from "nodemailer";

const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.SMTP_EMAIL,
    pass: process.env.SMTP_PASSWORD,
  },
});

export async function sendPasswordResetEmail(email, resetLink) {
  await transporter.sendMail({
    from: `"ShaadiSolver Support" <${process.env.SMTP_EMAIL}>`,
    to: email,
    subject: "Reset your ShaadiSolver password",
    text: `You requested a password reset for your ShaadiSolver account.

Open this link to reset your password:
${resetLink}

This link expires in 15 minutes.

If you did not request this, you can safely ignore this email.`,
    html: `
      <div style="font-family:Arial,sans-serif;max-width:560px;margin:auto;padding:24px;color:#333">
        <h2 style="color:#e11d48">ShaadiSolver</h2>
        <h3>Password Reset Request</h3>
        <p>We received a request to reset your password.</p>
        <p>Click below to choose a new password:</p>
        <a href="${resetLink}"
          style="display:inline-block;padding:13px 22px;background:#e11d48;color:white;text-decoration:none;border-radius:8px;font-weight:bold">
          Reset Password
        </a>
        <p style="margin-top:24px">This link expires in 15 minutes.</p>
        <p>If you did not request this, you can safely ignore this email.</p>
        <p>Regards,<br/>ShaadiSolver Team</p>
      </div>
    `,
  });
}

export default transporter;
