'use server';

function parseAddress(addr: string): { street: string; city: string } {
  if (!addr) return { street: '', city: '' };
  const lastComma = addr.lastIndexOf(',');
  if (lastComma === -1) return { street: addr.trim(), city: '' };
  const street = addr.substring(0, lastComma).trim();
  const cityRaw = addr.substring(lastComma + 1).trim();
  // Strip postal code like "00-001 " from start
  const city = cityRaw.replace(/^\d{2}-\d{3}\s+/, '');
  return { street, city };
}

/**
 * Fetches company details from GUS by NIP
 */
export async function getGusDataAction(nipInput: string) {
  const nip = nipInput?.replace(/[\s-]/g, '');
  if (!nip || nip.length !== 10) {
    throw new Error('Podaj prawidĹ‚owy NIP (10 cyfr)');
  }

  try {
    const today = new Date().toISOString().split('T')[0];
    const url = `https://wl-api.mf.gov.pl/api/search/nip/${nip}?date=${today}`;
    const res = await fetch(url, {
      headers: { 'Accept': 'application/json' },
      next: { revalidate: 0 },
    });

    if (!res.ok) {
      throw new Error('Nie znaleziono firmy w rejestrze GUS');
    }

    const json = await res.json();
    const subject = json?.result?.subject;
    if (!subject) {
      throw new Error('Nie znaleziono firmy');
    }

    const address = parseAddress(subject.workingAddress ?? subject.residenceAddress ?? '');

    return {
      name: subject.name ?? '',
      nip: subject.nip ?? nip,
      street: address.street,
      city: address.city,
    };
  } catch (err: unknown) {
    if (err instanceof Error && (err.message.includes('GUS') || err.message.includes('NIP'))) {
        throw err;
    }
    throw new Error('BĹ‚Ä…d poĹ‚Ä…czenia z rejestrem GUS');
  }
}
