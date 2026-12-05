import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const rulesText = fs.readFileSync(new URL('./firestore.rules', import.meta.url), 'utf8');
const blueprint = JSON.parse(fs.readFileSync(new URL('./firebase-blueprint.json', import.meta.url), 'utf8'));

// Structural and Dirty Dozen verification tests on firestore.rules & blueprint
test('firestore.rules enforces rules_version 2 and default-deny catch-all', () => {
  assert.match(rulesText, /^rules_version = '2';/);
  assert.match(rulesText, /match \/\{document=\*\*\} \{\s*allow read, write: if false;\s*\}/);
});

test('all blueprint collections have matching hardened rule blocks', () => {
  const paths = Object.keys(blueprint.firestore);
  for (const path of paths) {
    const collectionName = path.split('/').filter(Boolean)[0];
    assert.ok(
      rulesText.includes(`match /${collectionName}/`),
      `Missing match block for collection: ${collectionName}`
    );
  }
});

test('Dirty Dozen #1 & #2: users collection blocks self-assigned admin/staff role on create and update', () => {
  assert.match(rulesText, /incoming\(\)\.role == 'patient'/);
  assert.match(rulesText, /incoming\(\)\.role == existing\(\)\.role/);
});

test('Dirty Dozen #3: strict hasAll + hasOnly blueprint guards prevent shadow ghost fields', () => {
  assert.match(rulesText, /isValidOrder\(data\)/);
  assert.match(rulesText, /data\.keys\(\)\.hasOnly\(/);
});

test('Dirty Dozen #4: email check mandates email_verified == true', () => {
  assert.match(rulesText, /request\.auth\.token\.email_verified == true/);
});

test('Dirty Dozen #5 & #6: PII and orders list/get restrict non-owners', () => {
  assert.ok(!rulesText.includes('allow list: if isSignedIn();'));
  assert.match(rulesText, /resource\.data\.patientUid == request\.auth\.uid/);
  assert.match(rulesText, /allow get: if isValidId\(userId\) && \(isOwner\(userId\) \|\| isAdmin\(\)\);/);
});

test('Dirty Dozen #7 & #8: patient_notes strictly admin-only and medicine_costs restricted from patients', () => {
  assert.match(rulesText, /match \/patient_notes\/\{noteId\}[\s\S]*allow get: if isValidId\(noteId\) && isAdmin\(\);/);
  assert.match(rulesText, /match \/medicine_costs\/\{medicineId\}[\s\S]*allow list: if isAdmin\(\) \|\| isStaff\(\);/);
});

test('Dirty Dozen #9, #10, #11, #12: ID regex, parent service existence, request.time, and terminal locks', () => {
  assert.match(rulesText, /id\.matches\('\^\[a-zA-Z0-9_\\\\-\]\+\$'\)/);
  assert.match(rulesText, /exists\(\/databases\/\$\(database\)\/documents\/services\/\$\(incoming\(\)\.serviceId\)\)/);
  assert.match(rulesText, /incoming\(\)\.createdAt == request\.time/);
  assert.match(rulesText, /!\(existing\(\)\.status in \['delivered', 'cancelled'\]\)/);
});
