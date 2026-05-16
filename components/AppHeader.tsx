import Link from "next/link"
import { createClient } from "@/lib/supabase/server"
import SignOutButton from "./SignOutButton"

export default async function AppHeader() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  const initial = user?.email?.[0]?.toUpperCase() ?? "H"
  const clinicName =
    process.env.NEXT_PUBLIC_CLINIC_NAME ?? "Clínica Premium"

  return (
    <header className="bg-white border-b border-[#E5E5E2]">
      <div className="h-0.5 bg-[#D4A5A5]" />
      <div className="max-w-6xl mx-auto px-6 h-14 flex items-center justify-between">
        <div className="flex items-center gap-5">
          <Link
            href="/"
            className="font-heading text-xl text-[#0A0A0A] tracking-tight"
          >
            Harmonizy
          </Link>
          <span className="text-[#E5E5E2] select-none">|</span>
          <span className="text-sm text-[#737373]">{clinicName}</span>
        </div>

        <nav className="flex items-center gap-5">
          <Link
            href="/configuracoes/marca"
            className="text-sm text-[#737373] hover:text-[#0A0A0A] transition-colors"
          >
            Configurações
          </Link>
          <SignOutButton />
          <div className="w-7 h-7 rounded-full bg-[#EDD5D5] flex items-center justify-center flex-shrink-0">
            <span className="text-xs font-medium text-[#8B5C5C]">{initial}</span>
          </div>
        </nav>
      </div>
    </header>
  )
}
