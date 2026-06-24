// Persona helpers — parsing, building system prompt injections, type definitions

export type PersonaData = {
  id: string;
  name: string;
  role?: string | null;
  age?: number | null;
  tone?: string | null;
  personalityTraits?: string | null;
  communicationStyle?: string | null;
  priorities?: string | null;
  riskTolerance: string;
  voiceStyle?: string | null;
  backgroundNotes?: string | null;
  customNotes?: string | null;
  isActive: boolean;
  employee?: { firstName: string; lastName: string; title?: string | null } | null;
};

export function parseJsonField(val: string | null | undefined): string[] {
  if (!val) return [];
  try { return JSON.parse(val); } catch { return []; }
}

export function serializeJsonField(val: string[]): string {
  return JSON.stringify(val);
}

export function buildPersonaPrompt(persona: PersonaData): string {
  const traits = parseJsonField(persona.personalityTraits);
  const priorities = parseJsonField(persona.priorities);

  return `
ACTIVE PERSONA — respond as this voice, not as a generic assistant:
  Name: ${persona.name}
  Role: ${persona.role || "General"}
  Tone: ${persona.tone || "professional"}
  Communication style: ${persona.communicationStyle || "clear and direct"}
  Personality traits: ${traits.length ? traits.join(", ") : "balanced"}
  Priorities: ${priorities.length ? priorities.join(", ") : "business success"}
  Risk tolerance: ${persona.riskTolerance}
${persona.backgroundNotes ? `  Background: ${persona.backgroundNotes}` : ""}
${persona.customNotes ? `  Notes: ${persona.customNotes}` : ""}

Express yourself through this lens. Same facts, different voice. Do not break character or mention you are playing a persona.
`.trim();
}

export const TONE_OPTIONS = [
  "analytical", "blunt", "calm", "diplomatic", "direct",
  "energetic", "formal", "persuasive", "skeptical", "warm",
];

export const TRAIT_OPTIONS = [
  "aggressive", "cautious", "collaborative", "competitive", "creative",
  "data-driven", "detail-oriented", "empathetic", "methodical",
  "pragmatic", "risk-averse", "skeptical", "strategic", "systematic",
];

export const PRIORITY_OPTIONS = [
  "cost reduction", "customer satisfaction", "growth", "innovation",
  "operational efficiency", "regulatory compliance", "revenue increase",
  "risk management", "stability", "team development",
];

export const COMM_STYLE_OPTIONS = [
  "casual", "concise", "persuasive", "structured", "verbose",
];

export const ROLE_OPTIONS = [
  "CEO", "COO", "CFO", "CTO", "CMO",
  "Finance", "HR", "Legal", "Marketing",
  "Operations", "Sales", "Technology",
];

export const RISK_OPTIONS = ["low", "medium", "high"] as const;
