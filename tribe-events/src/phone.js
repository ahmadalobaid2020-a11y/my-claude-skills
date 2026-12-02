const ARABIC_DIGITS = '٠١٢٣٤٥٦٧٨٩';
const PERSIAN_DIGITS = '۰۱۲۳۴۵۶۷۸۹';

// Returns international digits without "+", or null when the input is not a phone.
export function normalizePhone(input, cc = '966') {
  if (typeof input !== 'string' && typeof input !== 'number') return null;
  let s = String(input).trim();
  s = s.replace(/[٠-٩]/g, (d) => ARABIC_DIGITS.indexOf(d)).replace(/[۰-۹]/g, (d) => PERSIAN_DIGITS.indexOf(d));
  const international = s.startsWith('+') || s.startsWith('00');
  let digits = s.replace(/\D/g, '');
  if (s.startsWith('00')) digits = digits.slice(2);
  if (!international) {
    if (digits.startsWith('0')) digits = cc + digits.replace(/^0+/, '');
    else if (!(digits.startsWith(cc) && digits.length > cc.length + 7)) digits = cc + digits;
  }
  if (digits.length < 10 || digits.length > 15) return null;
  return digits;
}
