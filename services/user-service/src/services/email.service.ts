import { Injectable, OnModuleInit } from '@nestjs/common';
import * as nodemailer from 'nodemailer';
import type { Transporter } from 'nodemailer';
import { loadUserServiceConfig, UserServiceConfig } from '@apiguard/shared-config';
import { createLogger, StructuredLogger } from '@apiguard/shared-logger';

export interface EmailPayload {
  to: string;
  subject: string;
  html: string;
  text?: string;
}

export interface EmailDispatchResult {
  success: boolean;
  messageId?: string;
  provider: string;
  error?: string;
}

@Injectable()
export class EmailService implements OnModuleInit {
  private logger: StructuredLogger;
  private config: UserServiceConfig;
  private smtpTransporter: Transporter | null = null;

  constructor() {
    this.logger = createLogger('email-service');
    this.config = loadUserServiceConfig();
  }

  async onModuleInit() {
    this.initializeProvider();
  }

  /**
   * Configure SMTP or SendGrid mail transport
   */
  private initializeProvider() {
    const { EMAIL_PROVIDER, SMTP_HOST, SMTP_PORT, SMTP_SECURE, SMTP_USER, SMTP_PASS, SENDGRID_API_KEY } = this.config;

    if (EMAIL_PROVIDER === 'sendgrid' && SENDGRID_API_KEY) {
      this.logger.info('Email service initialized with SendGrid v3 REST provider');
      return;
    }

    if (SMTP_HOST && SMTP_USER && SMTP_PASS) {
      this.smtpTransporter = nodemailer.createTransport({
        host: SMTP_HOST,
        port: SMTP_PORT,
        secure: SMTP_SECURE,
        auth: {
          user: SMTP_USER,
          pass: SMTP_PASS,
        },
        pool: true,
        maxConnections: 5,
        maxMessages: 100,
      });

      this.logger.info(`Email service initialized with SMTP transport (${SMTP_HOST}:${SMTP_PORT})`);
    } else {
      this.logger.info('Email service operating in development/console mode (credentials not configured)');
    }
  }

  /**
   * Generic dispatch method routing to SendGrid, SMTP, or Console Fallback
   */
  async sendMail(payload: EmailPayload): Promise<EmailDispatchResult> {
    const from = this.config.EMAIL_FROM;
    const { to, subject, html, text } = payload;

    // 1. SendGrid API
    if (this.config.EMAIL_PROVIDER === 'sendgrid' && this.config.SENDGRID_API_KEY) {
      try {
        const response = await fetch('https://api.sendgrid.com/v3/mail/send', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${this.config.SENDGRID_API_KEY}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            personalizations: [{ to: [{ email: to }] }],
            from: { email: from.includes('<') ? from.split('<')[1].replace('>', '').trim() : from },
            subject,
            content: [
              { type: 'text/plain', value: text || 'Please view this message in an HTML-compatible email client.' },
              { type: 'text/html', value: html },
            ],
          }),
        });

        const messageId = response.headers.get('x-message-id') || 'sg_dispatched';
        this.logger.info(`Dispatched email to ${to} via SendGrid`, { subject, status: response.status });
        return { success: true, messageId, provider: 'sendgrid' };
      } catch (error: any) {
        this.logger.error(`Failed to send email via SendGrid to ${to}`, error);
        // Fallback to console
      }
    }

    // 2. SMTP Transport
    if (this.smtpTransporter) {
      try {
        const info = await this.smtpTransporter.sendMail({
          from,
          to,
          subject,
          html,
          text: text || 'Please view this message in an HTML-compatible email client.',
        });

        this.logger.info(`Dispatched email to ${to} via SMTP`, { messageId: info.messageId, subject });
        return { success: true, messageId: info.messageId, provider: 'smtp' };
      } catch (error: any) {
        this.logger.error(`Failed to send email via SMTP to ${to}`, error);
        // Fallback to console
      }
    }

    // 3. Development / Console Fallback
    this.logger.info(`[TRANSACTIONAL EMAIL SIMULATION] To: ${to} | Subject: ${subject}`, {
      to,
      subject,
      preview: text ? text.substring(0, 150) : 'HTML email body dispatched',
    });

    return {
      success: true,
      messageId: `mock_${Date.now()}`,
      provider: 'console',
    };
  }

  /**
   * Send Email Verification Link
   */
  async sendVerificationEmail(to: string, firstName: string, token: string): Promise<EmailDispatchResult> {
    const frontendUrl = this.config.FRONTEND_URL || 'http://localhost:5173';
    const verificationUrl = `${frontendUrl}/verify-email?token=${token}&email=${encodeURIComponent(to)}`;

    const subject = 'Verify your APIGuard account email';
    const html = this.getVerificationEmailTemplate(firstName, verificationUrl, token);
    const text = `Hello ${firstName},\n\nPlease verify your APIGuard email by visiting:\n${verificationUrl}\n\nToken: ${token}\n\nThis verification link expires in 24 hours.`;

    return this.sendMail({ to, subject, html, text });
  }

  /**
   * Send Password Reset Link
   */
  async sendPasswordResetEmail(to: string, firstName: string, token: string): Promise<EmailDispatchResult> {
    const frontendUrl = this.config.FRONTEND_URL || 'http://localhost:5173';
    const resetUrl = `${frontendUrl}/reset-password?token=${token}&email=${encodeURIComponent(to)}`;

    const subject = 'Reset your APIGuard password';
    const html = this.getPasswordResetEmailTemplate(firstName, resetUrl, token);
    const text = `Hello ${firstName},\n\nA password reset request was received for your APIGuard account.\n\nReset your password at:\n${resetUrl}\n\nToken: ${token}\n\nThis reset link expires in 1 hour. If you did not make this request, you can safely ignore this email.`;

    return this.sendMail({ to, subject, html, text });
  }

  /**
   * Send Account Approved Notification
   */
  async sendAccountApprovedEmail(to: string, firstName: string, assignedRole = 'user'): Promise<EmailDispatchResult> {
    const frontendUrl = this.config.FRONTEND_URL || 'http://localhost:5173';
    const loginUrl = `${frontendUrl}/login`;

    const subject = 'Your APIGuard account access has been approved';
    const html = this.getAccountApprovedEmailTemplate(firstName, loginUrl, assignedRole);
    const text = `Hello ${firstName},\n\nYour APIGuard account request has been reviewed and approved with role: ${assignedRole}.\n\nYou can now sign in at:\n${loginUrl}`;

    return this.sendMail({ to, subject, html, text });
  }

  /**
   * Send Security Threat / Activity Alert
   */
  async sendSecurityAlertEmail(to: string, firstName: string, alertTitle: string, details: string): Promise<EmailDispatchResult> {
    const subject = `Security Alert: ${alertTitle}`;
    const html = this.getSecurityAlertEmailTemplate(firstName, alertTitle, details);
    const text = `Hello ${firstName},\n\nSecurity Notice: ${alertTitle}\n\n${details}\n\nIf this was not you, please sign in to APIGuard immediately and rotate your credentials.`;

    return this.sendMail({ to, subject, html, text });
  }

  // =========================================================================
  // Responsive Branded Email HTML Templates
  // =========================================================================

  private getEmailWrapper(content: string): string {
    return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>APIGuard Security</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #0f172a; color: #e2e8f0; margin: 0; padding: 24px 0; }
    .container { max-width: 580px; margin: 0 auto; background-color: #1e293b; border-radius: 12px; border: 1px solid #334155; overflow: hidden; }
    .header { padding: 28px 32px; background: linear-gradient(135deg, #0ea5e9 0%, #6366f1 100%); text-align: center; }
    .header h1 { margin: 0; color: #ffffff; font-size: 22px; font-weight: 700; letter-spacing: -0.5px; }
    .content { padding: 32px; font-size: 14px; line-height: 1.6; color: #cbd5e1; }
    .btn { display: inline-block; padding: 12px 24px; background-color: #0ea5e9; color: #ffffff !important; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 20px 0; }
    .code-box { background-color: #0f172a; border: 1px solid #334155; padding: 12px 16px; border-radius: 6px; font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; font-size: 13px; color: #38bdf8; word-break: break-all; margin: 16px 0; }
    .footer { padding: 20px 32px; background-color: #0f172a; border-top: 1px solid #334155; text-align: center; font-size: 12px; color: #64748b; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>🛡️ APIGuard Gateway & Security</h1>
    </div>
    <div class="content">
      ${content}
    </div>
    <div class="footer">
      <p>This automated notification was delivered securely by APIGuard Identity Service.<br>© ${new Date().getFullYear()} APIGuard. All rights reserved.</p>
    </div>
  </div>
</body>
</html>`;
  }

  private getVerificationEmailTemplate(name: string, verificationUrl: string, token: string): string {
    return this.getEmailWrapper(`
      <h2 style="color: #f8fafc; margin-top: 0;">Verify your email address</h2>
      <p>Hi <strong>${name || 'there'}</strong>,</p>
      <p>Thank you for registering with APIGuard. Please verify your email address to activate your account access.</p>
      <div style="text-align: center;">
        <a href="${verificationUrl}" class="btn">Verify Email Address</a>
      </div>
      <p style="font-size: 12px; color: #94a3b8;">Alternatively, you can copy and enter this raw verification token manually:</p>
      <div class="code-box">${token}</div>
      <p style="font-size: 12px; color: #94a3b8;">This link will expire in 24 hours. If you did not create an APIGuard account, no action is required.</p>
    `);
  }

  private getPasswordResetEmailTemplate(name: string, resetUrl: string, token: string): string {
    return this.getEmailWrapper(`
      <h2 style="color: #f8fafc; margin-top: 0;">Password Reset Request</h2>
      <p>Hi <strong>${name || 'there'}</strong>,</p>
      <p>We received a request to reset your password for your APIGuard account. Click the button below to choose a new password:</p>
      <div style="text-align: center;">
        <a href="${resetUrl}" class="btn" style="background-color: #6366f1;">Reset Password</a>
      </div>
      <p style="font-size: 12px; color: #94a3b8;">Or use this recovery token directly:</p>
      <div class="code-box">${token}</div>
      <p style="font-size: 12px; color: #ef4444; font-weight: 500;">This link is valid for 1 hour. If you did not request a password reset, please change your password or notify your system administrator immediately.</p>
    `);
  }

  private getAccountApprovedEmailTemplate(name: string, loginUrl: string, role: string): string {
    return this.getEmailWrapper(`
      <h2 style="color: #f8fafc; margin-top: 0;">🎉 Account Access Approved</h2>
      <p>Hi <strong>${name || 'there'}</strong>,</p>
      <p>Your APIGuard account has been approved by a platform administrator with role: <strong style="color: #38bdf8;">${role.toUpperCase()}</strong>.</p>
      <div style="text-align: center;">
        <a href="${loginUrl}" class="btn" style="background-color: #10b981;">Sign In to Dashboard</a>
      </div>
      <p>You can now sign in and begin managing microservices, API routes, rate-limiting policies, and security tokens.</p>
    `);
  }

  private getSecurityAlertEmailTemplate(name: string, alertTitle: string, details: string): string {
    return this.getEmailWrapper(`
      <h2 style="color: #f43f5e; margin-top: 0;">⚠️ Security Notice: ${alertTitle}</h2>
      <p>Hi <strong>${name || 'there'}</strong>,</p>
      <p>A security-sensitive action occurred on your APIGuard account:</p>
      <div class="code-box" style="color: #fca5a5; border-color: #ef4444/40;">
        ${details}
      </div>
      <p style="font-size: 12px; color: #94a3b8;">Timestamp: ${new Date().toUTCString()}</p>
      <p>If you authorized this activity, no further action is required. If this was not you, please lock your account or contact support immediately.</p>
    `);
  }
}
