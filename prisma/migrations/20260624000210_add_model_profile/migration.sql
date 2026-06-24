-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Persona" (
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
    "modelProvider" TEXT,
    "modelId" TEXT,
    "modelName" TEXT,
    "modelIsLocal" BOOLEAN NOT NULL DEFAULT false,
    "modelTemp" REAL,
    "modelMaxTokens" INTEGER,
    "modelCustom" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Persona_businessId_fkey" FOREIGN KEY ("businessId") REFERENCES "Business" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Persona_employeeId_fkey" FOREIGN KEY ("employeeId") REFERENCES "Employee" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_Persona" ("age", "backgroundNotes", "businessId", "communicationStyle", "createdAt", "customNotes", "employeeId", "id", "isActive", "name", "personalityTraits", "priorities", "riskTolerance", "role", "tone", "updatedAt", "voiceStyle") SELECT "age", "backgroundNotes", "businessId", "communicationStyle", "createdAt", "customNotes", "employeeId", "id", "isActive", "name", "personalityTraits", "priorities", "riskTolerance", "role", "tone", "updatedAt", "voiceStyle" FROM "Persona";
DROP TABLE "Persona";
ALTER TABLE "new_Persona" RENAME TO "Persona";
CREATE UNIQUE INDEX "Persona_employeeId_key" ON "Persona"("employeeId");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
