/**
 * Validate an email address format.
 */
export function isValidEmail(email: string): boolean {
  const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return re.test(email);
}

/**
 * Validate a passport number (alphanumeric, 6-12 characters).
 */
export function isValidPassportNumber(passport: string): boolean {
  const cleaned = passport.replace(/\s/g, '').toUpperCase();
  return /^[A-Z0-9]{6,12}$/.test(cleaned);
}

/**
 * Validate a Pakistani IBAN (starts with PK, 24 characters).
 */
export function isValidPakistaniIBAN(iban: string): boolean {
  const cleaned = iban.replace(/\s/g, '').toUpperCase();
  return /^PK\d{2}[A-Z]{4}\d{16}$/.test(cleaned);
}

/**
 * Validate a Pakistani mobile number (03XXXXXXXXX format).
 */
export function isValidPakistaniMobile(phone: string): boolean {
  const cleaned = phone.replace(/[\s\-+]/g, '');
  return /^03\d{9}$/.test(cleaned);
}

/**
 * Validate a date of birth (must be at least 18 years old).
 */
export function isValidDateOfBirth(dob: string): boolean {
  const date = new Date(dob);
  if (isNaN(date.getTime())) return false;

  const today = new Date();
  const age = today.getFullYear() - date.getFullYear();
  const monthDiff = today.getMonth() - date.getMonth();
  const dayDiff = today.getDate() - date.getDate();

  const actualAge = monthDiff < 0 || (monthDiff === 0 && dayDiff < 0)
    ? age - 1
    : age;

  return actualAge >= 18 && actualAge <= 120;
}

/**
 * Validate a top-up amount in USD.
 */
export function isValidTopUpAmount(amount: number): { valid: boolean; error: string | null } {
  if (isNaN(amount) || amount <= 0) {
    return { valid: false, error: 'Please enter a valid amount.' };
  }
  if (amount < 5) {
    return { valid: false, error: 'Minimum top-up is $5.' };
  }
  if (amount > 10000) {
    return { valid: false, error: 'Maximum top-up is $10,000.' };
  }
  return { valid: true, error: null };
}

/**
 * Validate a payment amount in PKR.
 */
export function isValidPaymentAmount(
  amount: number,
  balance: number
): { valid: boolean; error: string | null } {
  if (isNaN(amount) || amount <= 0) {
    return { valid: false, error: 'Please enter a valid amount.' };
  }
  if (amount < 1) {
    return { valid: false, error: 'Minimum payment is ₨1.' };
  }
  if (amount > balance) {
    return {
      valid: false,
      error: `Insufficient balance. You need ₨${Math.ceil(amount - balance).toLocaleString()} more.`,
    };
  }
  return { valid: true, error: null };
}

/**
 * Sanitize a string input (trim and remove excessive whitespace).
 */
export function sanitizeInput(input: string): string {
  return input.trim().replace(/\s+/g, ' ');
}

/**
 * Validate file for KYC upload (max 10MB, image types only).
 */
export function isValidKYCFile(
  file: File
): { valid: boolean; error: string | null } {
  const maxSize = 10 * 1024 * 1024; // 10MB
  const allowedTypes = [
    'image/jpeg',
    'image/jpg',
    'image/png',
    'image/webp',
    'image/heic',
    'image/heif',
  ];

  if (!allowedTypes.includes(file.type)) {
    return {
      valid: false,
      error: 'Please upload a JPEG, PNG, or WebP image.',
    };
  }
  if (file.size > maxSize) {
    return {
      valid: false,
      error: 'File size must be less than 10MB.',
    };
  }
  return { valid: true, error: null };
}

/**
 * List of nationalities for KYC form dropdown.
 */
export const NATIONALITIES = [
  'Afghan', 'Albanian', 'Algerian', 'American', 'Andorran', 'Angolan',
  'Argentine', 'Armenian', 'Australian', 'Austrian', 'Azerbaijani',
  'Bahraini', 'Bangladeshi', 'Barbadian', 'Belarusian', 'Belgian',
  'Belizean', 'Beninese', 'Bhutanese', 'Bolivian', 'Bosnian',
  'Brazilian', 'British', 'Bruneian', 'Bulgarian', 'Burkinabé',
  'Burmese', 'Burundian', 'Cambodian', 'Cameroonian', 'Canadian',
  'Central African', 'Chadian', 'Chilean', 'Chinese', 'Colombian',
  'Congolese', 'Costa Rican', 'Croatian', 'Cuban', 'Cypriot',
  'Czech', 'Danish', 'Djiboutian', 'Dominican', 'Dutch',
  'Ecuadorean', 'Egyptian', 'Emirati', 'English', 'Eritrean',
  'Estonian', 'Ethiopian', 'Fijian', 'Finnish', 'French',
  'Gabonese', 'Gambian', 'Georgian', 'German', 'Ghanaian',
  'Greek', 'Grenadian', 'Guatemalan', 'Guinean', 'Guyanese',
  'Haitian', 'Honduran', 'Hungarian', 'Icelandic', 'Indian',
  'Indonesian', 'Iranian', 'Iraqi', 'Irish', 'Israeli',
  'Italian', 'Ivorian', 'Jamaican', 'Japanese', 'Jordanian',
  'Kazakh', 'Kenyan', 'Kuwaiti', 'Kyrgyz', 'Laotian',
  'Latvian', 'Lebanese', 'Liberian', 'Libyan', 'Lithuanian',
  'Luxembourgish', 'Macedonian', 'Malagasy', 'Malawian', 'Malaysian',
  'Maldivian', 'Malian', 'Maltese', 'Mauritanian', 'Mauritian',
  'Mexican', 'Moldovan', 'Monacan', 'Mongolian', 'Montenegrin',
  'Moroccan', 'Mozambican', 'Namibian', 'Nepalese', 'New Zealand',
  'Nicaraguan', 'Nigerian', 'North Korean', 'Norwegian', 'Omani',
  'Pakistani', 'Panamanian', 'Paraguayan', 'Peruvian', 'Philippine',
  'Polish', 'Portuguese', 'Qatari', 'Romanian', 'Russian',
  'Rwandan', 'Saudi', 'Scottish', 'Senegalese', 'Serbian',
  'Sierra Leonean', 'Singaporean', 'Slovak', 'Slovenian', 'Somali',
  'South African', 'South Korean', 'Spanish', 'Sri Lankan', 'Sudanese',
  'Surinamese', 'Swedish', 'Swiss', 'Syrian', 'Taiwanese',
  'Tajik', 'Tanzanian', 'Thai', 'Togolese', 'Trinidadian',
  'Tunisian', 'Turkish', 'Turkmen', 'Ugandan', 'Ukrainian',
  'Uruguayan', 'Uzbek', 'Venezuelan', 'Vietnamese', 'Welsh',
  'Yemeni', 'Zambian', 'Zimbabwean',
];
