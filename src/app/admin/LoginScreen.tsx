"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { Eye, EyeOff, Lock } from "lucide-react";
import { login } from "./actions";
import { Button, inputClass } from "./ui";

export default function LoginScreen({ configured }: { configured: boolean }) {
  const [state, action, pending] = useActionState(login, null);
  const [show, setShow] = useState(false);

  return (
    <div className="flex min-h-dvh items-center justify-center bg-[#F7F2E9] px-4">
      <form action={action} className="w-full max-w-sm rounded-2xl border border-[#E6DCCB] bg-white p-8 shadow-[0_20px_60px_rgba(59,33,8,0.12)]">
        <div className="flex size-12 items-center justify-center rounded-xl bg-[#3B2108] font-serif text-sm font-semibold tracking-wider text-[#FDF3DC]">
          SMK
        </div>
        <h1 className="mt-6 text-2xl font-semibold text-[#2B1A0A]">Welcome back</h1>
        <p className="mt-1 text-sm text-[#8A6A4A]">Sign in to manage your artworks and enquiries.</p>

        {!configured && (
          <p className="mt-5 rounded-lg bg-amber-50 px-3 py-2.5 text-sm text-amber-800">
            Set <code className="font-mono text-xs">ADMIN_PASSWORD</code> in <code className="font-mono text-xs">.env.local</code> to enable sign-in.
          </p>
        )}

        <label htmlFor="admin-password" className="mt-6 block text-[0.8125rem] font-medium text-[#3B2108]">
          Password
        </label>
        <div className="relative mt-1.5">
          <Lock className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[#B39C80]" />
          <input
            id="admin-password"
            name="password"
            type={show ? "text" : "password"}
            autoComplete="current-password"
            required
            autoFocus
            className={`${inputClass} h-11 pl-9 pr-10`}
          />
          <button
            type="button"
            onClick={() => setShow((v) => !v)}
            className="absolute right-1.5 top-1/2 flex size-8 -translate-y-1/2 items-center justify-center rounded-md text-[#8A6A4A] hover:bg-[#F3EADB]"
            aria-label={show ? "Hide password" : "Show password"}
          >
            {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
          </button>
        </div>

        {state?.error && (
          <p className="mt-3 text-sm text-red-600" role="alert">
            {state.error}
          </p>
        )}

        <Button type="submit" variant="primary" loading={pending} className="mt-6 h-11 w-full">
          Sign in
        </Button>

        <Link href="/" className="mt-6 block text-center text-sm text-[#8A6A4A] hover:text-[#B45309]">
          ← Back to the website
        </Link>
      </form>
    </div>
  );
}
