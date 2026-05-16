import OpenAI from "openai"
import { readFileSync } from "fs"
import { join } from "path"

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

export interface Violacao {
  regra: string
  trecho: string
  severidade: "bloqueante" | "atencao"
  sugestao: string
}

export interface ValidadorOutput {
  aprovado: boolean
  violacoes: Violacao[]
  observacoes_tom: string
}

export async function executarValidador(
  copyOutput: object
): Promise<ValidadorOutput> {
  const template = loadPrompt("03_validador_compliance.md")
  const systemPrompt = fillTemplate(template, {
    COPY_OUTPUT: JSON.stringify(copyOutput, null, 2),
  })

  const response = await openai.chat.completions.create({
    model: "gpt-4o",
    messages: [{ role: "system", content: systemPrompt }],
    response_format: { type: "json_object" },
    temperature: 0.1,
  })

  return JSON.parse(response.choices[0].message.content!) as ValidadorOutput
}
