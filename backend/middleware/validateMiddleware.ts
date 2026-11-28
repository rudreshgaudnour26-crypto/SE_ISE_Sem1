import { ValidationError } from './errorMiddleware.ts';

export function requireNonEmptyString(value: unknown, fieldName: string, maxLength: number = 200): string {
  if (typeof value !== 'string') {
    throw new ValidationError(`${fieldName} must be a string`);
  }
  const trimmed = value.trim();
  if (!trimmed) {
    throw new ValidationError(`${fieldName} is required`);
  }
  if (trimmed.length > maxLength) {
    throw new ValidationError(`${fieldName} must be at most ${maxLength} characters`);
  }
  return trimmed;
}

export function optionalString(value: unknown, fieldName: string, maxLength: number = 500): string {
  if (value === undefined || value === null) {
    return '';
  }
  if (typeof value !== 'string') {
    throw new ValidationError(`${fieldName} must be a string`);
  }
  const trimmed = value.trim();
  if (trimmed.length > maxLength) {
    throw new ValidationError(`${fieldName} must be at most ${maxLength} characters`);
  }
  return trimmed;
}

export function requireEmail(value: unknown): string {
  const email = requireNonEmptyString(value, 'Email', 160).toLowerCase();
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    throw new ValidationError('Please enter a valid email address');
  }
  return email;
}

export function requirePositiveNumber(value: unknown, fieldName: string, allowZero: boolean = false): number {
  const parsed = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(parsed)) {
    throw new ValidationError(`${fieldName} must be a valid number`);
  }
  if (allowZero ? parsed < 0 : parsed <= 0) {
    throw new ValidationError(
      allowZero ? `${fieldName} cannot be negative` : `${fieldName} must be greater than zero`
    );
  }
  return Math.round(parsed * 100) / 100;
}

export function requirePositiveInteger(value: unknown, fieldName: string, max: number = 100): number {
  const parsed = typeof value === 'number' ? value : Number(value);
  if (!Number.isInteger(parsed) || parsed < 1 || parsed > max) {
    throw new ValidationError(`${fieldName} must be a whole number between 1 and ${max}`);
  }
  return parsed;
}

export function requireEnum<T extends string>(value: unknown, allowed: readonly T[], fieldName: string): T {
  if (typeof value !== 'string' || !allowed.includes(value as T)) {
    throw new ValidationError(`${fieldName} must be one of: ${allowed.join(', ')}`);
  }
  return value as T;
}

export function requireIsoDate(value: unknown, fieldName: string): string {
  const str = requireNonEmptyString(value, fieldName, 32);
  const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
  if (!dateRegex.test(str) || Number.isNaN(Date.parse(str))) {
    throw new ValidationError(`${fieldName} must be a valid YYYY-MM-DD date`);
  }
  return str;
}
