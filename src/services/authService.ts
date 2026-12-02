/**
 * Client-side authentication UI validation service (Frontend Demo Only).
 * No authentication backend is connected, and passwords are never persisted.
 */

export interface PasswordValidationResult {
  valid: boolean;
  error?: string;
}

export const authService = {
  validatePasswordChange(
    currentPassword: string,
    newPassword: string,
    confirmPassword: string
  ): PasswordValidationResult {
    if (!currentPassword || !newPassword || !confirmPassword) {
      return {
        valid: false,
        error: 'Please complete all password fields to test validation.',
      };
    }
    if (newPassword.length < 8) {
      return {
        valid: false,
        error: 'New password must be at least 8 characters long.',
      };
    }
    if (!/[A-Z]/.test(newPassword) || !/[0-9]/.test(newPassword)) {
      return {
        valid: false,
        error: 'New password should include at least one uppercase letter and one number.',
      };
    }
    if (newPassword === currentPassword) {
      return {
        valid: false,
        error: 'New password must be different from your current password.',
      };
    }
    if (newPassword !== confirmPassword) {
      return {
        valid: false,
        error: 'New password and confirmation password do not match.',
      };
    }
    return { valid: true };
  },
};
