/**
 * Details only the owner can fill in. Leave a value as null until it is real:
 * the pages show a highlighted [BLANK] in its place, and the legal pages show a
 * "draft" notice while any blank is left.
 */
export const SITE = {
  /** Legal name of the person or company that runs Ledgerly, e.g. "Jane Doe" or "Ledgerly LLC". */
  ownerName: 'Ledgerly.ai' as string | null,
  /** Where people write with privacy questions or deletion requests. */
  contactEmail: 'ledgerlyai@ledgerly.com' as string | null,
  /** The day the privacy policy takes effect, written out, e.g. "January 15, 2027". */
  privacyEffectiveDate: 'December 28, 2026' as string | null,
  /** The company that sends Ledgerly's emails (password resets), e.g. "Amazon SES". */
  emailProvider: 'Gmail' as string | null,
  /** The company that hosts the database, e.g. "Amazon Web Services". */
  databaseHost: 'TiDB Cloud' as string | null,
  /** The youngest age allowed to use Ledgerly, e.g. "13" or "18". */
  minimumAge: '16' as string | null,
};

export const siteHasBlanks = Object.values(SITE).some((v) => v === null);
