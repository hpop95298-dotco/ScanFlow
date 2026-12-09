/**
 * ScanFlow project credits — SINGLE SOURCE OF TRUTH.
 *
 * Used by the About & Credits page, the API metadata endpoint and documentation.
 *
 * RULES (approved by the project owners):
 *  - Never remove or replace these credits.
 *  - Never invent contributor names, roles, institutions or ownership claims.
 *  - Team/contributor details change ONLY when explicitly authorized by the project owners.
 *  - Placeholders stay placeholders until confirmed details are provided.
 *
 * The English texts are the official approved wording. The Arabic texts are working
 * translations awaiting review by the project owners; the English originals are always
 * shown alongside them on the Credits page.
 */

export interface LocalizedText {
  en: string;
  ar: string;
}

export interface Contributor {
  name: string;
  role: LocalizedText;
}

export interface ProjectCredits {
  projectName: string;
  officialCategory: LocalizedText;
  tagline: LocalizedText;
  conceptAndDirection: LocalizedText;
  /** Empty until the project owners provide confirmed contributor details. */
  contributors: readonly Contributor[];
  /** Placeholder fields awaiting confirmation. `null` means "not yet provided". */
  pending: {
    teamSize: number | null;
    institution: string | null;
    milestones: string | null;
  };
}

export const PROJECT_CREDITS: ProjectCredits = Object.freeze({
  projectName: 'ScanFlow',
  officialCategory: {
    en: 'Universal Smart Inventory & Asset Management Platform',
    ar: 'منصة ذكية شاملة لإدارة المخزون والأصول',
  },
  tagline: {
    en: 'Scan Smarter. Manage Better.',
    ar: 'امسح بذكاء. أدِر بشكل أفضل.',
  },
  conceptAndDirection: {
    en: 'ScanFlow Project Team',
    ar: 'فريق مشروع ScanFlow',
  },
  contributors: Object.freeze([]),
  pending: Object.freeze({
    teamSize: null,
    institution: null,
    milestones: null,
  }),
});
