// Spielleiter-PIN: nur gegen versehentliches Landen im Spielleiter-Bereich, kein echter Schutz.
// Gespeichert wird nur ein SHA-256-Wert (mit der Geräte-ID gesalzen), nie die PIN selbst.

export function pinGueltig(pin: string): boolean {
  return /^\d{4,8}$/.test(pin);
}

export async function pinHash(pin: string, salz: string): Promise<string> {
  const daten = new TextEncoder().encode(`dnd-pin:${salz}:${pin}`);
  const hash = await crypto.subtle.digest('SHA-256', daten);
  return [...new Uint8Array(hash)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

export async function pinPruefen(pin: string, salz: string, gespeichert: string | undefined): Promise<boolean> {
  if (!gespeichert) return false;
  return (await pinHash(pin, salz)) === gespeichert;
}
