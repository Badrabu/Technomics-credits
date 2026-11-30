/**
 * Dirty Dozen Security Test Specification for Meridian Credit Firestore Rules.
 * Verifies all 12 adversarial payloads from security_spec.md against the hardened ruleset.
 */

export interface SecurityTestCase {
  id: string;
  name: string;
  collection: string;
  docId?: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  auth: { uid: string; email_verified: boolean } | null;
  payload?: Record<string, unknown>;
  existingDoc?: Record<string, unknown>;
  expected: 'PERMISSION_DENIED';
  enforcedByRule: string;
}

export const DIRTY_DOZEN_TESTS: SecurityTestCase[] = [
  {
    id: 'P1',
    name: 'Unauthenticated Read on Proprietary Insight',
    collection: 'insightNotes',
    docId: 'note_1',
    operation: 'get',
    auth: null,
    expected: 'PERMISSION_DENIED',
    enforcedByRule: 'isVerifiedUser() requires request.auth != null',
  },
  {
    id: 'P2',
    name: 'Unverified Email Spoof on Alert Rule Create',
    collection: 'alertRules',
    docId: 'rule_1',
    operation: 'create',
    auth: { uid: 'userA', email_verified: false },
    payload: { ownerId: 'userA', bondId: 'crwv-925-29', threshold: 450 },
    expected: 'PERMISSION_DENIED',
    enforcedByRule: 'isVerifiedUser() requires request.auth.token.email_verified == true',
  },
  {
    id: 'P3',
    name: 'Cross-Tenant PII Scrape on Users Collection',
    collection: 'users',
    docId: 'userA',
    operation: 'get',
    auth: { uid: 'userB', email_verified: true },
    expected: 'PERMISSION_DENIED',
    enforcedByRule: 'isOwner(userId) strictly restricts get to request.auth.uid == userId; list is always false',
  },
  {
    id: 'P4',
    name: 'Identity Spoofing on Insight Note Create',
    collection: 'insightNotes',
    docId: 'note_spoof',
    operation: 'create',
    auth: { uid: 'userA', email_verified: true },
    payload: { ownerId: 'userB', bondId: 'crwv-925-29', title: 'Spoof' },
    expected: 'PERMISSION_DENIED',
    enforcedByRule: 'isValidInsightNote enforces data.ownerId == request.auth.uid',
  },
  {
    id: 'P5',
    name: 'Shadow Field Injection on Alert Rule Create',
    collection: 'alertRules',
    docId: 'rule_shadow',
    operation: 'create',
    auth: { uid: 'userA', email_verified: true },
    payload: { ownerId: 'userA', bondId: 'ALL_BONDS', isAdmin: true },
    expected: 'PERMISSION_DENIED',
    enforcedByRule: 'isValidAlertRule enforces data.keys().hasOnly([...])',
  },
  {
    id: 'P6',
    name: 'ID Poisoning with Oversized or Illegal Document ID',
    collection: 'alertRules',
    docId: 'bad$id!'.repeat(30),
    operation: 'create',
    auth: { uid: 'userA', email_verified: true },
    expected: 'PERMISSION_DENIED',
    enforcedByRule: 'isValidId enforces size <= 128 and regex ^[a-zA-Z0-9_\\-]+$',
  },
  {
    id: 'P7',
    name: 'Denial-of-Wallet Oversized Thesis String',
    collection: 'insightNotes',
    docId: 'note_big',
    operation: 'create',
    auth: { uid: 'userA', email_verified: true },
    payload: { ownerId: 'userA', thesis: 'x'.repeat(5000) },
    expected: 'PERMISSION_DENIED',
    enforcedByRule: 'isValidInsightNote enforces isValidString(data.thesis, 1, 2500)',
  },
  {
    id: 'P8',
    name: 'Client-Forged Timestamp on Create',
    collection: 'alertRules',
    docId: 'rule_time',
    operation: 'create',
    auth: { uid: 'userA', email_verified: true },
    payload: { ownerId: 'userA', createdAt: '2020-01-01T00:00:00Z' },
    expected: 'PERMISSION_DENIED',
    enforcedByRule: 'create requires incoming().createdAt == request.time',
  },
  {
    id: 'P9',
    name: 'Owner Hijack Update on Insight Note',
    collection: 'insightNotes',
    docId: 'note_1',
    operation: 'update',
    auth: { uid: 'userA', email_verified: true },
    existingDoc: { ownerId: 'userA' },
    payload: { ownerId: 'userB' },
    expected: 'PERMISSION_DENIED',
    enforcedByRule: 'update enforces incoming().ownerId == existing().ownerId and affectedKeys().hasOnly([...])',
  },
  {
    id: 'P10',
    name: 'Value Poisoning on Allowed Key (Wrong Type)',
    collection: 'alertRules',
    docId: 'rule_1',
    operation: 'update',
    auth: { uid: 'userA', email_verified: true },
    existingDoc: { ownerId: 'userA', threshold: 400 },
    payload: { threshold: 'not-a-number' },
    expected: 'PERMISSION_DENIED',
    enforcedByRule: 'isValidAlertRule wraps allow update and requires data.threshold is number',
  },
  {
    id: 'P11',
    name: 'Terminal State Reopen on Resolved Alert Event',
    collection: 'alertEvents',
    docId: 'evt_resolved',
    operation: 'update',
    auth: { uid: 'userA', email_verified: true },
    existingDoc: { ownerId: 'userA', status: 'resolved' },
    payload: { status: 'open' },
    expected: 'PERMISSION_DENIED',
    enforcedByRule: 'update requires existing().status != "resolved"',
  },
  {
    id: 'P12',
    name: 'Unfiltered Cross-Tenant List Scrape',
    collection: 'insightNotes',
    operation: 'list',
    auth: { uid: 'userA', email_verified: true },
    expected: 'PERMISSION_DENIED',
    enforcedByRule: 'allow list explicitly evaluates existing().ownerId == request.auth.uid',
  },
];
