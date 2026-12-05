# Security Specification & Payload-First Verification

## 1. Data Invariants
1. **Identity & RBAC Integrity**: Users cannot self-assign `role: 'admin'` or `role: 'staff'` in `users/{userId}` or write to `staff_roles/{userId}`. Only the verified bootstrapped admin (`mrrjtechstudio@gmail.com` with `email_verified == true`) or an active admin in `staff_roles` can manage `staff_roles` and promote roles.
2. **PII & Clinical Note Isolation**: `users/{userId}`, `users/{userId}/addresses`, `orders`, `prescriptions`, and `appointments` can only be read by the document owner (`uid == request.auth.uid`), verified staff (`isStaff()`), or admin (`isAdmin()`). Private clinical notes (`patient_notes`) are strictly restricted to `isAdmin()` only—patients and staff cannot list or read other patients' clinical notes.
3. **Wholesale Margin Isolation**: `medicine_costs/{medicineId}` (`costPrice`, `supplier`) is strictly restricted to `isAdmin() || isStaff()`. Public visitors only read `medicines/{medicineId}`.
4. **Parent & Relational Integrity**: An `appointments/{appointmentId}` creation must reference an existing `services/{serviceId}` document (`exists(...)`).
5. **Terminal State & Action Partitioning**: Once an order reaches `delivered` or `cancelled`, or an appointment reaches `completed` or `cancelled`, non-admin users cannot modify it. Patients can only cancel `pending` orders or reschedule/cancel non-completed appointments.
6. **Temporal & ID Hardening**: All document IDs match `^[a-zA-Z0-9_\-]+$` (`<= 128` chars), every string has explicit `.size()` bounds, arrays are bounded (`<= 50`) and type-checked, and `createdAt`/`updatedAt` strictly equal `request.time`.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Self-Promotion on Profile Create**: `{ uid: "attacker", displayName: "Eve", role: "admin", createdAt: serverTime, updatedAt: serverTime }` -> MUST FAIL (`PERMISSION_DENIED`).
2. **Privilege Escalation on Profile Update**: Updating `users/attacker` with `{ role: "staff" }` -> MUST FAIL (`PERMISSION_DENIED`).
3. **Shadow Ghost Field Injection**: Creating `orders/o1` with extra key `isPaidOverride: true` -> MUST FAIL (`hasOnly` rejection).
4. **Unverified Admin Email Spoof**: Request with `email: "mrrjtechstudio@gmail.com"` and `email_verified: false` -> MUST FAIL (`email_verified == true` check).
5. **Cross-Patient Order Scraping**: `list /orders` without `patientUid == request.auth.uid` filter by a patient -> MUST FAIL (`allow list` checks `resource.data.patientUid == request.auth.uid`).
6. **Cross-Patient PII Get**: `get /users/victimUid` by another authenticated patient -> MUST FAIL (`isOwner` check).
7. **Clinical Note Access by Staff/Patient**: `get /patient_notes/n1` by a patient or staff account -> MUST FAIL (`isAdmin()` only).
8. **Wholesale Cost Price Scraping**: `list /medicine_costs` by a patient -> MUST FAIL (`isAdmin() || isStaff()`).
9. **ID Poisoning / Resource Exhaustion**: Writing `/orders/<1500_char_id>` or `patientName` with 50KB string -> MUST FAIL (`isValidId` and `.size()` checks).
10. **Orphaned Appointment Creation**: Creating `/appointments/a1` with `serviceId: "nonexistent-service"` -> MUST FAIL (`exists(/databases/$(database)/documents/services/$(incoming().serviceId))`).
11. **Timestamp Forgery**: Creating `/orders/o2` with backdated `createdAt` not equal to `request.time` -> MUST FAIL (`incoming().createdAt == request.time`).
12. **Terminal Order State Tampering**: Patient updating an order already in `delivered` state back to `pending` -> MUST FAIL (terminal lock + action keys check).
