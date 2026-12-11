-- Performance indexes for client list/detail and nested address lookups.
-- Does not modify any PlanConfig (or other) data rows.
CREATE INDEX IF NOT EXISTS "Client_userId_idx" ON "Client"("userId");
CREATE INDEX IF NOT EXISTS "Address_clientId_idx" ON "Address"("clientId");
