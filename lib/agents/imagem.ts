import OpenAI from "openai"
import { createClient } from "@/lib/supabase/server"

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY })

export async function gerarEPersistirImagem(
  promptDalle: string,
  postId: string
): Promise<string | null> {
  try {
    const response = await openai.images.generate({
      model: "gpt-image-1",
      prompt: promptDalle,
      size: "1024x1536",
      quality: "high",
      n: 1,
    })

    const imageData = response.data?.[0]
    if (!imageData) return null

    let imageBuffer: Buffer

    if (imageData.b64_json) {
      imageBuffer = Buffer.from(imageData.b64_json, "base64")
    } else if (imageData.url) {
      const imageResponse = await fetch(imageData.url)
      imageBuffer = Buffer.from(await imageResponse.arrayBuffer())
    } else {
      return null
    }

    const supabase = await createClient()
    const filename = `${postId}/${Date.now()}.png`

    const { error } = await supabase.storage
      .from("post-images")
      .upload(filename, imageBuffer, {
        contentType: "image/png",
        upsert: true,
      })

    if (error) {
      console.error("Storage upload error:", error)
      return null
    }

    const {
      data: { publicUrl },
    } = supabase.storage.from("post-images").getPublicUrl(filename)

    return publicUrl
  } catch (error) {
    console.error("Image generation error:", error)
    return null
  }
}
