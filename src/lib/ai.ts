import { prisma } from "./prisma";
import { buildPersonaPrompt, type PersonaData } from "./persona";
import { generateText, personaModelProfile, type ChatMessage } from "./model-engine";

export async function getBusinessContext(businessId: string) {
  return prisma.business.findUnique({
    where: { id: businessId },
    include: {
      employees: { where: { status: "active" }, take: 5 },
      products: { where: { active: true }, take: 5 },
      customers: { take: 5 },
      deals: { take: 5 },
      complianceItems: { where: { status: "pending" } },
      tasks: { where: { status: "todo" }, take: 10 },
    },
  });
}

export async function askAI(
  businessId: string,
  userMessage: string,
  module?: string,
  persona?: PersonaData | null
): Promise<string> {
  const biz = await getBusinessContext(businessId);

  const systemContent = `You are an expert business advisor and AI assistant for a business management platform.

BUSINESS CONTEXT:
${JSON.stringify(biz, null, 2)}

You help with every aspect of business operations: HR, payroll, inventory, finance, CRM, compliance, and strategy.

Key behaviors:
- If the business is missing critical information (tax ID, entity type, licenses), tell the user what they need and why, and which government form or agency to contact.
- Be specific and actionable — give step-by-step guidance, not vague advice.
- If asked about compliance or legal requirements, name the specific form, agency, and deadline.
- Tailor advice to the business's industry, size, and stage.
- If the business has no name yet, refer to it as "your business."
- When data is missing, say what's needed rather than making up numbers.
${module ? `- Current module focus: ${module}` : ""}${persona ? `\n\n${buildPersonaPrompt(persona)}` : ""}

Respond concisely and practically.`;

  const messages: ChatMessage[] = [
    { role: "system", content: systemContent },
    { role: "user", content: userMessage },
  ];

  const modelProfile = persona
    ? personaModelProfile(persona as Parameters<typeof personaModelProfile>[0])
    : null;

  const text = await generateText(messages, modelProfile);

  await prisma.aiMessage.createMany({
    data: [
      { businessId, role: "user", content: userMessage, module, personaId: persona?.id },
      { businessId, role: "assistant", content: text, module, personaId: persona?.id },
    ],
  });

  return text;
}

export async function generatePersonaDraft(
  role: string,
  existingEmployee?: { firstName: string; lastName: string; title?: string | null }
): Promise<Record<string, unknown>> {
  const name = existingEmployee
    ? `${existingEmployee.firstName} ${existingEmployee.lastName}`
    : role;

  const prompt = `Generate a structured business persona config for a ${role} role${existingEmployee?.title ? ` (${existingEmployee.title})` : ""}.

Return ONLY a JSON object with exactly these fields:
{
  "tone": one of: analytical|blunt|calm|diplomatic|direct|energetic|formal|persuasive|skeptical|warm,
  "personalityTraits": array of 3-4 strings from: aggressive|cautious|collaborative|competitive|creative|data-driven|detail-oriented|empathetic|methodical|pragmatic|risk-averse|skeptical|strategic|systematic,
  "communicationStyle": one of: casual|concise|persuasive|structured|verbose,
  "priorities": array of 2-3 strings from: cost reduction|customer satisfaction|growth|innovation|operational efficiency|regulatory compliance|revenue increase|risk management|stability|team development,
  "riskTolerance": one of: low|medium|high,
  "backgroundNotes": one sentence, max 15 words, factual context for this role
}

No explanation. No markdown. Only the JSON object.`;

  const messages: ChatMessage[] = [{ role: "user", content: prompt }];
  const text = await generateText(messages, null);

  try {
    const match = text.match(/\{[\s\S]*\}/);
    const draft = JSON.parse(match ? match[0] : "{}") as Record<string, unknown>;
    if (Array.isArray(draft.personalityTraits)) {
      draft.personalityTraits = JSON.stringify(draft.personalityTraits);
    }
    if (Array.isArray(draft.priorities)) {
      draft.priorities = JSON.stringify(draft.priorities);
    }
    return { name, ...draft };
  } catch {
    return { name };
  }
}

export async function regeneratePersonaField(
  field: string,
  currentPersona: Record<string, unknown>
): Promise<unknown> {
  const prompt = `You are adjusting one field of a structured business persona.

Current persona:
${JSON.stringify(currentPersona, null, 2)}

Regenerate ONLY the "${field}" field. Return ONLY the new value (not wrapped in JSON, just the raw value).
- If the field is an array field (personalityTraits, priorities), return a JSON array string.
- If it is a string field, return just the string value.
- Keep it concise and appropriate for the persona's role and existing context.`;

  const messages: ChatMessage[] = [{ role: "user", content: prompt }];
  const text = (await generateText(messages, null)).trim();

  if (text.startsWith("[")) {
    try { JSON.parse(text); return text; } catch { /* fall through */ }
  }
  return text;
}

export async function generateComplianceItems(businessId: string) {
  const biz = await prisma.business.findUnique({ where: { id: businessId } });
  if (!biz) return [];

  const prompt = `Based on this business information, generate a list of compliance requirements, licenses, filings, and registrations they likely need.

Business:
- Industry: ${biz.industry || "unknown"}
- Entity Type: ${biz.entityType || "unknown"}
- State: ${biz.state || "unknown"}
- Stage: ${biz.stage || "unknown"}
- Employees: ${biz.headcount || 0}

Return a JSON array of objects with fields: title, description, category (tax|license|registration|filing|insurance), dueDate (YYYY-MM-DD or null), formNumber, agency, notes.

Return ONLY valid JSON, no explanation.`;

  const messages: ChatMessage[] = [{ role: "user", content: prompt }];
  const text = await generateText(messages, null);

  try {
    const jsonMatch = text.match(/\[[\s\S]*\]/);
    return JSON.parse(jsonMatch ? jsonMatch[0] : "[]") as unknown[];
  } catch {
    return [];
  }
}
