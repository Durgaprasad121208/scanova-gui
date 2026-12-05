/** 0–4 score used by the strength meter. */
export function passwordStrength(pw: string): { score: number; label: string; color: string } {
  let score = 0;
  if (pw.length >= 8) score++;
  if (pw.length >= 12) score++;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score++;
  if (/\d/.test(pw) && /[^A-Za-z0-9]/.test(pw)) score++;
  if (pw.length < 8) score = Math.min(score, 1);
  const labels = [
    { label: 'Too short', color: '#B42318' },
    { label: 'Weak', color: '#B42318' },
    { label: 'Fair', color: '#7A4A00' },
    { label: 'Strong', color: '#0F6B43' },
    { label: 'Very strong', color: '#0F6B43' },
  ];
  return { score, ...labels[score] };
}

/** Random password like "kT4m-9xQa-Rw2p-Lz7v" using the browser's secure random generator. */
export function generatePassword(): string {
  const alphabet = 'abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = new Uint32Array(16);
  crypto.getRandomValues(bytes);
  const chars = Array.from(bytes, (b) => alphabet[b % alphabet.length]);
  return [0, 4, 8, 12].map((i) => chars.slice(i, i + 4).join('')).join('-');
}
