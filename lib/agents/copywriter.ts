import OpenAI from "openai"
import { readFileSync } from "fs"
import { join } from "path"
import type { CopyOutput } from "@/lib/types"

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

export async function executarCopywriter(
  brandContext: string,
  instrucaoCopywriter: object,
  feedbackAnterior?: string
): Promise<CopyOutput> {
  const template = loadPrompt("02_copywriter.md")
  const systemPrompt = fillTemplate(template, {
    BRAND_CONTEXT: brandContext,
    INSTRUCAO_ORQUESTRADOR: JSON.stringify(instrucaoCopywriter, null, 2),
  })

  const messages: OpenAI.ChatCompletionMessageParam[] = [
    { role: "system", content: systemPrompt },
  ]

  if (feedbackAnterior) {
    messages.push({
      role: "user",
      content: `O validador de compliance reprovou sua versão anterior. Refaça corrigindo:\n\n${feedbackAnterior}`,
    })
  }

  const response = await openai.chat.completions.create({
    model: "gpt-4o",
    messages,
    response_format: { type: "json_object" },
    temperature: 0.7,
  })

  return JSON.parse(response.choices[0].message.content!) as CopyOutput
}
