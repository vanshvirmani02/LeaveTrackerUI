const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_MIN_DIGITS = 10;
const PHONE_MAX_DIGITS = 10;
const INDIAN_MOBILE_REGEX = /^[6-9]\d{9}$/;
const PHONE_ALLOWED_REGEX = /^[+]?[\d\s()-]*$/;
const PASSWORD_MIN_LENGTH = 6;

const ACCOUNT_HOLDER_NAME_REGEX = /^[A-Za-z]+(?:[ '.-][A-Za-z]+)*$/;
const BANK_NAME_REGEX = /^[A-Za-z0-9][A-Za-z0-9 &.'()-]*$/;
const COMPANY_NAME_REGEX = BANK_NAME_REGEX;
const BANK_ACCOUNT_NUMBER_REGEX = /^\d{9,18}$/;
const IFSC_CODE_REGEX = /^[A-Z]{4}0[A-Z0-9]{6}$/;
const BANK_BRANCH_REGEX = /^[A-Za-z0-9]+(?:[ ,.'-][A-Za-z0-9]+)*$/;
const UPI_ID_REGEX = /^[a-zA-Z0-9._-]{2,256}@[a-zA-Z]{2,64}$/;
const PERSON_NAME_REGEX = /^[A-Za-z]+(?:[ '.-][A-Za-z]+)*$/;

export { PASSWORD_MIN_LENGTH, PHONE_MIN_DIGITS, PHONE_MAX_DIGITS };

export const NUMERIC_LIMITS = {
  phoneDigits: PHONE_MAX_DIGITS,
  salaryDigits: 12,
  payrollAmountDigits: 12,
  yearsOfExperienceDigits: 4,
  maxYearsOfExperience: 60,
  leaveQuotaDigits: 3,
  bankAccountDigits: 18,
  payrollDecimalPlaces: 2,
  payrollInputMaxLength: 15,
} as const;

export const MAX_SALARY_AMOUNT = 10 ** NUMERIC_LIMITS.salaryDigits - 1;
export const MAX_LEAVE_QUOTA = 10 ** NUMERIC_LIMITS.leaveQuotaDigits - 1;
export const MAX_PAYROLL_AMOUNT = 999_999_999_999.99;

export interface PhoneValidationOptions {
  minDigits?: number;
  maxDigits?: number;
  indianMobile?: boolean;
}

export function sanitizePhoneInput(
  value: string,
  maxDigits: number = PHONE_MAX_DIGITS
): string {
  return value.replace(/\D/g, "").slice(0, maxDigits);
}

export function sanitizeDigitsInput(value: string, maxLength?: number): string {
  const digits = value.replace(/\D/g, "");
  return maxLength ? digits.slice(0, maxLength) : digits;
}

export function sanitizeNonNegativeIntegerInput(
  value: string,
  maxLength?: number
): string {
  return sanitizeDigitsInput(value, maxLength);
}

export function sanitizeNonNegativeDecimalInput(
  value: string,
  options?: { maxDecimals?: number; maxLength?: number }
): string {
  const maxDecimals = options?.maxDecimals ?? 2;
  let cleaned = value.replace(/[^\d.]/g, "");
  const dotIndex = cleaned.indexOf(".");

  if (dotIndex === -1) {
    return options?.maxLength ? cleaned.slice(0, options.maxLength) : cleaned;
  }

  const whole = cleaned.slice(0, dotIndex);
  const fraction = cleaned
    .slice(dotIndex + 1)
    .replace(/\./g, "")
    .slice(0, maxDecimals);

  cleaned = fraction.length > 0 ? `${whole}.${fraction}` : `${whole}.`;

  return options?.maxLength ? cleaned.slice(0, options.maxLength) : cleaned;
}

export function isValidNonNegativeInteger(value: string): boolean {
  const trimmed = value.trim();
  return trimmed === "" || /^\d+$/.test(trimmed);
}

export function isValidNonNegativeDecimal(
  value: string,
  maxDecimals = 2
): boolean {
  const trimmed = value.trim();
  if (trimmed === "") {
    return true;
  }

  const pattern =
    maxDecimals > 0
      ? new RegExp(`^\\d+(\\.\\d{1,${maxDecimals}})?$`)
      : /^\d+$/;

  return pattern.test(trimmed);
}

export function sanitizeIfscInput(value: string): string {
  return value.replace(/[^a-zA-Z0-9]/g, "").toUpperCase().slice(0, 11);
}

export function sanitizeAlphaNameInput(value: string, maxLength = 100): string {
  return value.replace(/[^A-Za-z\s.'-]/g, "").slice(0, maxLength);
}

export function sanitizeCompanyNameInput(value: string, maxLength = 100): string {
  return value.replace(/[^A-Za-z0-9 &.'()-]/g, "").slice(0, maxLength);
}

export function validateRequired(
  value: string,
  message: string
): string | null {
  return value.trim() ? null : message;
}

export function validateEmail(value: string): string | null {
  if (!value.trim()) {
    return "Please enter your email";
  }

  if (!EMAIL_REGEX.test(value.trim())) {
    return "Please enter a valid email address";
  }

  return null;
}

export function validatePhone(
  value: string,
  fieldName = "contact number",
  options?: PhoneValidationOptions
): string | null {
  const minDigits = options?.minDigits ?? PHONE_MIN_DIGITS;
  const maxDigits = options?.maxDigits ?? PHONE_MAX_DIGITS;
  const indianMobile = options?.indianMobile ?? true;

  const trimmed = value.trim();
  if (!trimmed) {
    return `Please enter your ${fieldName}`;
  }

  if (!PHONE_ALLOWED_REGEX.test(trimmed)) {
    return `Please enter a valid ${fieldName}`;
  }

  const digits = trimmed.replace(/\D/g, "");

  if (digits.length < minDigits || digits.length > maxDigits) {
    return `Enter a valid ${minDigits}-digit ${fieldName}`;
  }

  if (indianMobile && !INDIAN_MOBILE_REGEX.test(digits)) {
    return `Enter a valid ${minDigits}-digit mobile number starting with 6, 7, 8, or 9`;
  }

  if (/^(\d)\1+$/.test(digits)) {
    return `Please enter a valid ${fieldName}`;
  }

  return null;
}

export function validatePassword(
  value: string,
  options?: { required?: boolean; minLength?: number }
): string | null {
  const trimmed = value;
  const isRequired = options?.required !== false;
  const minLength = options?.minLength ?? PASSWORD_MIN_LENGTH;

  if (!trimmed.trim()) {
    return isRequired ? "Please enter your password" : null;
  }

  if (trimmed.length < minLength) {
    return `Password must be at least ${minLength} characters`;
  }

  return null;
}

export function validatePersonName(
  value: string,
  fieldName = "name"
): string | null {
  const trimmed = value.trim();
  if (!trimmed) {
    return `Please enter ${fieldName}`;
  }

  if (trimmed.length < 2) {
    return `${fieldName} must be at least 2 characters`;
  }

  if (!PERSON_NAME_REGEX.test(trimmed)) {
    return `Enter a valid ${fieldName} using letters only`;
  }

  return null;
}

export function validateAccountHolderName(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) {
    return "Account holder name is required";
  }

  if (trimmed.length < 2) {
    return "Account holder name must be at least 2 characters";
  }

  if (!ACCOUNT_HOLDER_NAME_REGEX.test(trimmed)) {
    return "Enter a valid account holder name using letters only";
  }

  return null;
}

export function validateBankName(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) {
    return "Bank name is required";
  }

  if (trimmed.length < 2) {
    return "Bank name must be at least 2 characters";
  }

  if (!BANK_NAME_REGEX.test(trimmed)) {
    return "Enter a valid bank name";
  }

  return null;
}

export function validateCompanyName(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) {
    return "Company name is required";
  }

  if (trimmed.length < 2) {
    return "Company name must be at least 2 characters";
  }

  if (!COMPANY_NAME_REGEX.test(trimmed)) {
    return "Company name can only contain letters, numbers, spaces, and & . ' ( ) -";
  }

  return null;
}

export function validateBankAccountNumber(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) {
    return "Account number is required";
  }

  if (!BANK_ACCOUNT_NUMBER_REGEX.test(trimmed)) {
    return "Enter a valid account number (9-18 digits)";
  }

  return null;
}

export function validateIfscCode(value: string): string | null {
  const trimmed = value.trim().toUpperCase();
  if (!trimmed) {
    return "IFSC code is required";
  }

  if (!IFSC_CODE_REGEX.test(trimmed)) {
    return "Enter a valid IFSC code (e.g. SBIN0001234)";
  }

  return null;
}

export function validateBankBranch(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) {
    return "Branch is required";
  }

  if (trimmed.length < 2) {
    return "Branch must be at least 2 characters";
  }

  if (!BANK_BRANCH_REGEX.test(trimmed)) {
    return "Enter a valid branch name";
  }

  return null;
}

export function validateUpiId(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) {
    return null;
  }

  if (!UPI_ID_REGEX.test(trimmed)) {
    return "Enter a valid UPI ID (e.g. name@upi)";
  }

  return null;
}

export function validateConfirmBankAccountNumber(
  value: string,
  original: string
): string | null {
  if (!value.trim()) {
    return "Please confirm account number";
  }

  const formatError = validateBankAccountNumber(value);
  if (formatError) {
    return formatError;
  }

  if (value !== original) {
    return "Account numbers do not match";
  }

  return null;
}

export function validatePositiveNumber(
  value: string,
  fieldName: string,
  options?: {
    required?: boolean;
    allowZero?: boolean;
    integerOnly?: boolean;
    maxValue?: number;
  }
): string | null {
  const trimmed = value.trim();
  const isRequired = options?.required !== false;
  const allowZero = options?.allowZero ?? true;

  if (!trimmed) {
    return isRequired ? `${fieldName} is required` : null;
  }

  if (options?.integerOnly && !/^\d+$/.test(trimmed)) {
    return `${fieldName} must be a whole number`;
  }

  if (!options?.integerOnly && !isValidNonNegativeDecimal(trimmed, 2)) {
    return `${fieldName} must be a valid number`;
  }

  const parsed = Number(trimmed);
  if (!Number.isFinite(parsed)) {
    return `${fieldName} must be a valid number`;
  }

  if (options?.integerOnly && !Number.isInteger(parsed)) {
    return `${fieldName} must be a whole number`;
  }

  if (parsed < 0 || (!allowZero && parsed === 0)) {
    return allowZero
      ? `${fieldName} cannot be negative`
      : `${fieldName} must be greater than zero`;
  }

  if (options?.maxValue !== undefined && parsed > options.maxValue) {
    return `${fieldName} cannot exceed ${options.maxValue}`;
  }

  return null;
}

export function validateNonNegativeAmount(
  value: string,
  fieldName: string,
  options?: { required?: boolean; maxValue?: number }
): string | null {
  const trimmed = value.trim();
  const isRequired = options?.required !== false;

  if (!trimmed) {
    return isRequired ? `${fieldName} is required` : null;
  }

  const parsed = Number(trimmed);
  if (!Number.isFinite(parsed) || parsed < 0) {
    return `${fieldName} cannot be negative`;
  }

  if (!isValidNonNegativeDecimal(trimmed, 2)) {
    return `${fieldName} must be a valid number`;
  }

  if (options?.maxValue !== undefined && parsed > options.maxValue) {
    return `${fieldName} cannot exceed ${options.maxValue.toLocaleString("en-IN")}`;
  }

  return null;
}

export function validateMaxNotGreaterThan(
  maxValue: string,
  limitValue: string,
  maxFieldName: string,
  limitFieldName: string
): string | null {
  const maxTrimmed = maxValue.trim();
  if (!maxTrimmed) {
    return null;
  }

  const max = Number(maxTrimmed);
  const limit = Number(limitValue.trim());

  if (!Number.isFinite(max) || !Number.isFinite(limit)) {
    return null;
  }

  if (max > limit) {
    return `${maxFieldName} cannot be greater than ${limitFieldName}`;
  }

  return null;
}

export function validateDuplicateName(
  value: string,
  existingNames: string[],
  options?: { exclude?: string; fieldName?: string }
): string | null {
  const trimmed = value.trim();
  if (!trimmed) {
    return null;
  }

  const normalized = trimmed.toLowerCase();
  const exclude = options?.exclude?.trim().toLowerCase();
  const fieldName = options?.fieldName ?? "name";

  const isDuplicate = existingNames.some((name) => {
    const candidate = name.trim().toLowerCase();
    if (!candidate) {
      return false;
    }
    if (exclude && candidate === exclude) {
      return false;
    }
    return candidate === normalized;
  });

  if (isDuplicate) {
    return `A ${fieldName} with this name already exists`;
  }

  return null;
}

export function validateFiscalYearStart(value: string): string | null {
  const requiredError = validateRequired(value, "Fiscal year start is required");
  if (requiredError) {
    return requiredError;
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return "Enter a valid fiscal year start date";
  }

  return null;
}

export function validateDateRange(start: string, end: string): string | null {
  if (!start || !end) {
    return null;
  }

  if (new Date(start) > new Date(end)) {
    return "End date cannot be before start date";
  }

  return null;
}

export function validateSelect(
  value: string,
  message: string,
  invalidValues: string[] = []
): string | null {
  if (!value.trim() || invalidValues.includes(value)) {
    return message;
  }

  return null;
}

export function buildFieldErrors<T extends string>(
  validators: Array<{ field: T; error: string | null | undefined }>
): Partial<Record<T, string>> {
  const result: Partial<Record<T, string>> = {};

  for (const { field, error } of validators) {
    if (error) {
      result[field] = error;
    }
  }

  return result;
}

export function hasFieldErrors<T extends string>(
  errors: Partial<Record<T, string>>
): boolean {
  return Object.keys(errors).length > 0;
}

export function firstValidationError(
  ...errors: Array<string | null | undefined>
): string | null {
  return errors.find(Boolean) ?? null;
}

export function validateFormElement(form: HTMLFormElement): boolean {
  if (!form.checkValidity()) {
    form.reportValidity();
    return false;
  }

  return true;
}
