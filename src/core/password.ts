/**
 * Password rules shared by the server (register, change password) and the sign-up screen. Honest and
 * strict, without a wall of red rules: at least 10 characters, not a common password, not your own
 * name or email, not one character repeated.
 */
const COMMON = new Set(
  `password password1 password12 password123 passw0rd 123456 1234567 12345678 123456789 1234567890 0123456789
  qwerty qwerty123 qwertyuiop asdfghjkl zxcvbnm 1q2w3e4r 1q2w3e4r5t qazwsx abc123 abcd1234 iloveyou
  letmein welcome welcome1 welcome123 admin admin123 administrator monkey dragon football baseball
  sunshine princess starwars superman batman master shadow trustno1 whatever freedom michael jordan
  computer internet changeme secret secret123 default login access hello123 kenya kenya123 nairobi
  nairobi123 mombasa jesus jesus123 godisgood blessed blessing mpesa safaricom styra styra123
  1111111111 0000000000 1212121212 9876543210 987654321 11111111 00000000 88888888 12341234 11223344
  aaaaaaaaaa abcdefghij qwertyuiopasdf iloveyou123 password2024 password2025 password2026`
    .split(/\s+/)
    .filter(Boolean),
);

export type PasswordIssue = 'TOO_SHORT' | 'COMMON' | 'PERSONAL' | 'REPEATED';

export function passwordIssues(pw: string, who: { email?: string; name?: string } = {}): PasswordIssue[] {
  const issues: PasswordIssue[] = [];
  const lower = pw.toLowerCase();
  if (pw.length < 10) issues.push('TOO_SHORT');
  if (COMMON.has(lower) || COMMON.has(lower.replace(/[^a-z0-9]/g, ''))) issues.push('COMMON');
  const personal = [who.email?.split('@')[0], ...(who.name ?? '').split(/\s+/)].map((s) => s?.toLowerCase().trim()).filter((s): s is string => Boolean(s && s.length >= 3));
  if (personal.some((p) => lower === p || (lower.includes(p) && lower.length - p.length < 5))) issues.push('PERSONAL');
  if (pw.length > 0 && new Set(pw).size <= 2) issues.push('REPEATED');
  return issues;
}

/** 0 (empty) to 4 (strong). Drives the field outline on the sign-up screen. */
export function passwordStrength(pw: string, who: { email?: string; name?: string } = {}): 0 | 1 | 2 | 3 | 4 {
  if (!pw) return 0;
  if (passwordIssues(pw, who).length) return 1;
  const classes = [/[a-z]/, /[A-Z]/, /\d/, /[^A-Za-z0-9]/].filter((r) => r.test(pw)).length;
  const score = (pw.length >= 14 ? 2 : pw.length >= 12 ? 1 : 0) + (classes >= 3 ? 1 : 0) + (classes >= 2 ? 1 : 0);
  return score >= 3 ? 4 : score >= 2 ? 3 : 2;
}

const WORDS =
  `amber basil cedar coral delta ember fable fern frost glade harbor indigo iris jade juniper kestrel lagoon
  linen maple marble meadow mint nectar olive onyx opal orbit pebble pine plum quartz raven river saffron
  sage silk slate spruce summit thistle tide timber topaz tulip velvet willow zephyr acacia baobab savanna`
    .split(/\s+/)
    .filter(Boolean);

/** Three words, a number and a capital: easy to type on a phone, hard to guess (about 60 bits). */
export function suggestPassword(random: (n: number) => number = cryptoRandom): string {
  const pick = () => WORDS[random(WORDS.length)];
  const words = [pick(), pick(), pick()];
  words[random(3)] = words[random(3)].replace(/^./, (c) => c.toUpperCase());
  return `${words.join('-')}-${10 + random(90)}`;
}

function cryptoRandom(n: number): number {
  const buf = new Uint32Array(1);
  globalThis.crypto.getRandomValues(buf);
  return buf[0] % n;
}
