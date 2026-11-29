export function normalizeEmail(email: string): string;
export function normalizeUsername(username: string): string;
export function usernameKey(username: string): string;

export interface RegistrationValidationResult {
  valid: boolean;
  errors: string[];
  sanitized: {
    email: string;
    username: string;
    usernameLower: string;
    displayName: string;
  };
}

export function validateRegistrationInput(input: {
  email: string;
  password: string;
  username: string;
  displayName: string;
}): RegistrationValidationResult;

export function validateProfilePatch(input: {
  username?: string;
  displayName?: string;
  bio?: string;
  privacy?: 'public' | 'private';
  avatarUrl?: string | null;
}): {
  valid: boolean;
  errors: string[];
  patch: {
    username?: string;
    displayName?: string;
    bio?: string;
    privacy?: 'public' | 'private';
    avatarUrl?: string | null;
  };
};
