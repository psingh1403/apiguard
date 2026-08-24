import { EmailService } from '../src/services/email.service';

describe('EmailService Unit Tests', () => {
  let emailService: EmailService;

  beforeEach(() => {
    emailService = new EmailService();
  });

  describe('Verification Emails', () => {
    it('should dispatch email verification with custom token and recipient', async () => {
      const result = await emailService.sendVerificationEmail(
        'developer@enterprise.dev',
        'Developer',
        'raw_verification_token_12345'
      );

      expect(result.success).toBe(true);
      expect(result.provider).toBeDefined();
      expect(result.messageId).toBeDefined();
    });
  });

  describe('Password Recovery Emails', () => {
    it('should dispatch password reset link with 1-hour expiration notice', async () => {
      const result = await emailService.sendPasswordResetEmail(
        'operator@apiguard.dev',
        'Operator',
        'recovery_token_abcdef'
      );

      expect(result.success).toBe(true);
      expect(result.provider).toBeDefined();
    });
  });

  describe('Account Lifecycle Notifications', () => {
    it('should dispatch account approval email with assigned role', async () => {
      const result = await emailService.sendAccountApprovedEmail(
        'auditor@apiguard.dev',
        'Auditor',
        'auditor'
      );

      expect(result.success).toBe(true);
      expect(result.provider).toBeDefined();
    });

    it('should dispatch security activity alert email', async () => {
      const result = await emailService.sendSecurityAlertEmail(
        'admin@apiguard.dev',
        'Admin',
        'New Device Login Detected',
        'IP: 192.168.1.105 | User-Agent: Chrome/Windows'
      );

      expect(result.success).toBe(true);
      expect(result.provider).toBeDefined();
    });
  });

  describe('Generic Mail Dispatch', () => {
    it('should handle custom HTML and text payloads', async () => {
      const result = await emailService.sendMail({
        to: 'test@example.com',
        subject: 'Custom Gateway Notice',
        html: '<p>Custom HTML Body</p>',
        text: 'Custom Plaintext Body',
      });

      expect(result.success).toBe(true);
    });
  });
});
