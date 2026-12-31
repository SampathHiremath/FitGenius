# FitGenius MySQL Database Relationship Diagram

```mermaid
erDiagram
    ACCOUNTS_USER ||--o| TRAINERS_PROFILE : "has (role=trainer)"
    ACCOUNTS_USER ||--o| MEMBERS_PROFILE : "has (role=member)"
    TRAINERS_PROFILE ||--o{ MEMBERS_PROFILE : "assigned_trainer"

    MEMBERS_PROFILE ||--o{ MEMBERSHIPS_SUBSCRIPTION : "subscribes"
    MEMBERSHIPS_PLAN ||--o{ MEMBERSHIPS_SUBSCRIPTION : "defines"

    MEMBERS_PROFILE ||--o{ PAYMENTS_PAYMENT : "makes"
    MEMBERSHIPS_SUBSCRIPTION ||--o{ PAYMENTS_PAYMENT : "covers"
    ACCOUNTS_USER ||--o{ PAYMENTS_PAYMENT : "recorded_by"

    MEMBERS_PROFILE ||--o{ ATTENDANCE_RECORD : "logs"
    ACCOUNTS_USER ||--o{ ATTENDANCE_RECORD : "recorded_by"

    ACCOUNTS_USER ||--o{ WORKOUTS_PLAN : "created_by"
    MEMBERS_PROFILE ||--o{ WORKOUTS_PLAN : "assigned_member"
    WORKOUTS_PLAN ||--o{ WORKOUTS_EXERCISE : "contains"
    WORKOUTS_PLAN ||--o{ WORKOUTS_SCHEDULE : "scheduled_on"

    MEMBERS_PROFILE ||--o{ WORKOUTS_PROGRESS : "tracks"
    WORKOUTS_PLAN ||--o{ WORKOUTS_PROGRESS : "linked_plan"

    ACCOUNTS_USER ||--o{ AI_CONVERSATION : "owns"
    AI_CONVERSATION ||--o{ AI_MESSAGE : "contains"
    ACCOUNTS_USER ||--o{ AI_GENERATED_WORKOUT_PLAN : "saves"
    ACCOUNTS_USER ||--o{ AI_GENERATED_NUTRITION_PLAN : "saves"
```

## Notes
- **Primary Database**: MySQL 8.0 (`utf8mb4` charset, `STRICT_TRANS_TABLES`).
- **Cascade Behavior**: Deleting a `User` removes their `MemberProfile` or `TrainerProfile` (`CASCADE`); deleting a `TrainerProfile` sets `MemberProfile.assigned_trainer` to `NULL` (`SET_NULL`) so member records are preserved.
- **Data Integrity**: `MembershipPlan` uses `PROTECT` on `MemberSubscription` so plans with existing history cannot be deleted accidentally.
