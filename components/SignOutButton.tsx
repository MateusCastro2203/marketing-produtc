"use client"

import { createClient } from "@/lib/supabase/client"
import { useRouter } from "next/navigation"

export default function SignOutButton() {
  const router = useRouter()
  const supabase = createClient()

  async function signOut() {
    await supabase.auth.signOut()
    router.push("/login")
  }

  return (
    <button
      onClick={signOut}
      className="text-sm text-[#737373] hover:text-[#0A0A0A] transition-colors"
    >
      Sair
    </button>
  )
}
