-- AlterTable
ALTER TABLE "AiMessage" ADD COLUMN "personaId" TEXT;

-- CreateTable
CREATE TABLE "Persona" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "businessId" TEXT NOT NULL,
    "employeeId" TEXT,
    "name" TEXT NOT NULL,
    "role" TEXT,
    "age" INTEGER,
    "tone" TEXT,
    "personalityTraits" TEXT,
    "communicationStyle" TEXT,
    "priorities" TEXT,
    "riskTolerance" TEXT NOT NULL DEFAULT 'medium',
    "voiceStyle" TEXT,
    "backgroundNotes" TEXT,
    "customNotes" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Persona_businessId_fkey" FOREIGN KEY ("businessId") REFERENCES "Business" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Persona_employeeId_fkey" FOREIGN KEY ("employeeId") REFERENCES "Employee" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateIndex
CREATE UNIQUE INDEX "Persona_employeeId_key" ON "Persona"("employeeId");
