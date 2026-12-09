import { describe, expect, it } from 'vitest';
import { PROJECT_CREDITS } from './credits';

// These tests guard the approved project attribution against accidental edits.
describe('PROJECT_CREDITS', () => {
  it('preserves the approved project identity', () => {
    expect(PROJECT_CREDITS.projectName).toBe('ScanFlow');
    expect(PROJECT_CREDITS.officialCategory.en).toBe(
      'Universal Smart Inventory & Asset Management Platform',
    );
    expect(PROJECT_CREDITS.tagline.en).toBe('Scan Smarter. Manage Better.');
    expect(PROJECT_CREDITS.conceptAndDirection.en).toBe('ScanFlow Project Team');
  });

  it('does not contain invented contributors', () => {
    expect(PROJECT_CREDITS.contributors).toHaveLength(0);
    expect(PROJECT_CREDITS.pending).toEqual({
      teamSize: null,
      institution: null,
      milestones: null,
    });
  });

  it('is immutable at runtime', () => {
    expect(Object.isFrozen(PROJECT_CREDITS)).toBe(true);
  });
});
