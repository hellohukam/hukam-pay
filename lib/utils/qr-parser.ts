import type { ParsedQRCode, QRNetwork } from '@/types';

/**
 * Parse a TLV (Tag-Length-Value) encoded EMVCo QR string.
 * Returns a map of tag -> value for the top-level TLV structure.
 */
function parseTLV(data: string): Map<string, string> {
  const result = new Map<string, string>();
  let i = 0;

  while (i < data.length) {
    if (i + 4 > data.length) break;

    const tag = data.substring(i, i + 2);
    i += 2;

    const lengthStr = data.substring(i, i + 2);
    const length = parseInt(lengthStr, 10);
    i += 2;

    if (isNaN(length) || length < 0 || i + length > data.length) break;

    const value = data.substring(i, i + length);
    i += length;

    result.set(tag, value);
  }

  return result;
}

/**
 * Parse nested TLV within a parent TLV value (e.g., tag 26 contents).
 */
function parseNestedTLV(data: string): Map<string, string> {
  return parseTLV(data);
}

/**
 * Detect the payment network from the merchant account information (tag 26-51).
 */
function detectNetwork(tlvData: Map<string, string>): {
  network: QRNetwork;
  merchantAccountData: Map<string, string>;
  merchantAccountTag: string;
} {
  // Check tags 26-51 for merchant account information
  for (let tagNum = 26; tagNum <= 51; tagNum++) {
    const tag = tagNum.toString().padStart(2, '0');
    const value = tlvData.get(tag);

    if (!value) continue;

    const nested = parseNestedTLV(value);
    const networkIdentifier = (nested.get('00') || '').toLowerCase();

    if (
      networkIdentifier.includes('raast') ||
      networkIdentifier.includes('1link') ||
      networkIdentifier.includes('pk.com.1link')
    ) {
      return { network: 'raast', merchantAccountData: nested, merchantAccountTag: tag };
    }

    if (
      networkIdentifier.includes('jazzcash') ||
      networkIdentifier.includes('jazz') ||
      networkIdentifier.includes('mobilink')
    ) {
      return { network: 'jazzcash', merchantAccountData: nested, merchantAccountTag: tag };
    }

    if (
      networkIdentifier.includes('easypaisa') ||
      networkIdentifier.includes('telenor') ||
      networkIdentifier.includes('tmfb')
    ) {
      return { network: 'easypaisa', merchantAccountData: nested, merchantAccountTag: tag };
    }

    // Check if the nested 01 tag has a Pakistani IBAN (starts with PK)
    const accountId = nested.get('01') || '';
    if (accountId.toUpperCase().startsWith('PK')) {
      return { network: 'raast', merchantAccountData: nested, merchantAccountTag: tag };
    }

    // Check if it looks like a Pakistani mobile number
    if (/^03\d{9}$/.test(accountId)) {
      return { network: 'jazzcash', merchantAccountData: nested, merchantAccountTag: tag };
    }
  }

  return {
    network: 'unknown',
    merchantAccountData: new Map(),
    merchantAccountTag: '',
  };
}

/**
 * Format an IBAN string with spaces every 4 characters.
 */
export function formatIBAN(iban: string): string {
  const cleaned = iban.replace(/\s/g, '').toUpperCase();
  return cleaned.replace(/(.{4})/g, '$1 ').trim();
}

/**
 * Extract a Pakistani phone number from a string.
 * Accepts formats: 03XXXXXXXXX, +923XXXXXXXXX, 923XXXXXXXXX
 */
function extractPhoneNumber(value: string): string | null {
  const cleaned = value.replace(/[\s\-+]/g, '');

  // Match 03XXXXXXXXX
  const match03 = cleaned.match(/(03\d{9})/);
  if (match03) return match03[1];

  // Match 923XXXXXXXXX
  const match92 = cleaned.match(/^92(3\d{9})$/);
  if (match92) return '0' + match92[1];

  return null;
}

/**
 * Parse a QR code string from Pakistani payment networks.
 * Supports Raast P2M, JazzCash, and EasyPaisa EMVCo QR formats.
 * Never throws — always returns a ParsedQRCode object.
 */
export function parseQRCode(rawString: string): ParsedQRCode {
  const defaultResult: ParsedQRCode = {
    network: 'unknown',
    merchantName: 'Unknown Merchant',
    merchantIban: null,
    raastId: null,
    phoneNumber: null,
    amount: null,
    currency: 'PKR',
    rawData: rawString,
  };

  if (!rawString || typeof rawString !== 'string' || rawString.length < 10) {
    return defaultResult;
  }

  try {
    const trimmed = rawString.trim();
    const tlvData = parseTLV(trimmed);

    // If TLV parsing yielded nothing useful, return default
    if (tlvData.size === 0) {
      return defaultResult;
    }

    const { network, merchantAccountData } = detectNetwork(tlvData);

    // Extract merchant name from tag 59
    const merchantName = tlvData.get('59') || 'Unknown Merchant';

    // Extract transaction amount from tag 54
    const amountStr = tlvData.get('54');
    const amount = amountStr ? parseFloat(amountStr) : null;

    // Extract transaction currency from tag 53 (5765 = PKR numeric code)
    const currencyCode = tlvData.get('53');
    const currency = currencyCode === '586' ? 'PKR' : 'PKR';

    // Extract account identifiers from merchant account data
    const accountId = merchantAccountData.get('01') || merchantAccountData.get('02') || '';
    const accountId2 = merchantAccountData.get('03') || '';

    let merchantIban: string | null = null;
    let raastId: string | null = null;
    let phoneNumber: string | null = null;

    switch (network) {
      case 'raast': {
        // Raast typically uses IBAN in tag 01
        if (accountId.toUpperCase().startsWith('PK')) {
          merchantIban = accountId.toUpperCase();
          raastId = accountId.toUpperCase();
        } else if (accountId2.toUpperCase().startsWith('PK')) {
          merchantIban = accountId2.toUpperCase();
          raastId = accountId2.toUpperCase();
        }
        // Some Raast QRs have a phone number as alternate ID
        const phone = extractPhoneNumber(accountId) || extractPhoneNumber(accountId2);
        if (phone) phoneNumber = phone;
        break;
      }

      case 'jazzcash': {
        phoneNumber = extractPhoneNumber(accountId) || extractPhoneNumber(accountId2);
        // JazzCash may also include IBAN for merchant accounts
        if (accountId.toUpperCase().startsWith('PK')) {
          merchantIban = accountId.toUpperCase();
        }
        break;
      }

      case 'easypaisa': {
        phoneNumber = extractPhoneNumber(accountId) || extractPhoneNumber(accountId2);
        if (accountId.toUpperCase().startsWith('PK')) {
          merchantIban = accountId.toUpperCase();
        }
        break;
      }

      default: {
        // Try to extract anything useful
        if (accountId.toUpperCase().startsWith('PK')) {
          merchantIban = accountId.toUpperCase();
        }
        const phone = extractPhoneNumber(accountId);
        if (phone) phoneNumber = phone;
        break;
      }
    }

    return {
      network,
      merchantName,
      merchantIban,
      raastId,
      phoneNumber,
      amount: amount && !isNaN(amount) ? amount : null,
      currency,
      rawData: rawString,
    };
  } catch {
    return defaultResult;
  }
}

// ─────────────────────────────────────────────────────
// TEST CASES (as comments for reference)
// ─────────────────────────────────────────────────────

// Test 1: Raast P2M QR with IBAN and amount
// Input: "00020101021226490016pk.com.1link.raast0117PK36MEZN00015801015204541253035865405245005802PK5913Cafe Aylanto6007Karachi63041234"
// Expected: { network: 'raast', merchantName: 'Cafe Aylanto', merchantIban: 'PK36MEZN0001580101', raastId: 'PK36MEZN0001580101', amount: 2450, currency: 'PKR' }

// Test 2: Raast P2M QR without amount
// Input: "00020101021126490016pk.com.1link.raast0117PK86HABB00014000015204541253035865802PK5910Test Store6009Islamabad63041234"
// Expected: { network: 'raast', merchantName: 'Test Store', amount: null }

// Test 3: JazzCash QR with mobile number
// Input: "00020101021226280008JazzCash011103001234567520454125303586540510005802PK5915JazzCash Merchant6006Lahore63041234"
// Expected: { network: 'jazzcash', phoneNumber: '03001234567', merchantName: 'JazzCash Merchant', amount: 1000 }

// Test 4: JazzCash QR without amount
// Input: "00020101021126280008JazzCash011103451234567520454125303586540010005802PK5912Mobile Shop6007Karachi63041234"
// Expected: { network: 'jazzcash', phoneNumber: '03451234567', amount: null }

// Test 5: EasyPaisa QR with phone
// Input: "00020101021226300009EasyPaisa011103331234567520454125303586540520005802PK5914EasyPaisa Shop6009Islamabad63041234"
// Expected: { network: 'easypaisa', phoneNumber: '03331234567', merchantName: 'EasyPaisa Shop', amount: 2000 }

// Test 6: EasyPaisa with Telenor identifier
// Input: "00020101021226280007Telenor011103111234567520454125303586540530005802PK5911Telenor Hub6006Lahore63041234"
// Expected: { network: 'easypaisa', phoneNumber: '03111234567' }

// Test 7: Unknown/malformed QR - too short
// Input: "00020101"
// Expected: { network: 'unknown', merchantName: 'Unknown Merchant' }

// Test 8: Empty string
// Input: ""
// Expected: { network: 'unknown', merchantName: 'Unknown Merchant' }

// Test 9: Non-EMVCo string (URL-based QR)
// Input: "https://raast.sbp.org.pk/pay?id=PK36MEZN0001580101"
// Expected: { network: 'unknown', rawData preserved }

// Test 10: Raast QR with phone-based Raast ID
// Input: "00020101021226490016pk.com.1link.raast011103009876543520454125303586540115005802PK5908PhoneQR6007Karachi63041234"
// Expected: { network: 'raast', phoneNumber: '03009876543' }

// Test 11: QR with special characters in merchant name
// Input: "00020101021226490016pk.com.1link.raast0117PK36MEZN0001580101520454125303586540120005802PK5921Café & Restaurant Ltd6007Karachi63041234"
// Expected: { network: 'raast', merchantName contains 'Café' }

// Test 12: Large amount QR
// Input: "00020101021226490016pk.com.1link.raast0117PK36MEZN0001580101520454125303586407100000005802PK5910Big Purchase6007Karachi63041234"
// Expected: amount: 1000000 or parsed large value
