import OpenAI from "openai"
import { readFileSync } from "fs"
import { join } from "path"
import type { BriefingInput, EstrategiaVisual } from "@/lib/types"

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY })

function loadPrompt(filename: string): string {
  return readFileSync(join(process.cwd(), "prompts", filename), "utf-8")
}

function fillTemplate(template: string, vars: Record<string, string>): string {
  let result = template
  for (const [key, value] of Object.entries(vars)) {
    result = result.replaceAll(`{{${key}}}`, value)
  }
  return result
}

export interface OrquestradorOutput {
  analise_briefing: string
  instrucao_copywriter: object
  estrategia_visual: EstrategiaVisual
  bloqueio?: string
}

export async function executarOrquestrador(
  briefing: BriefingInput,
  brandContext: string
): Promise<OrquestradorOutput> {
  const template = loadPrompt("01_orquestrador.md")
  const systemPrompt = fillTemplate(template, {
    BRAND_CONTEXT: brandContext,
    BRIEFING_INPUT: JSON.stringify(briefing, null, 2),
  })

  const response = await openai.chat.completions.create({
    model: "gpt-4o",
    messages: [{ role: "system", content: systemPrompt }],
    response_format: { type: "json_object" },
    temperature: 0.4,
  })

  return JSON.parse(response.choices[0].message.content!) as OrquestradorOutput
}
