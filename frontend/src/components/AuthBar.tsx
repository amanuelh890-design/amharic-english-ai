"use client";

import { useEffect, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";

interface AuthBarProps {
  onUserChange: (user: User | null) => void;
}

export default function AuthBar({ onUserChange }: AuthBarProps) {
  const [user, setUser] = useState<User | null>(null);
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);

  useEffect(() => {
    if (!supabase) return;

    supabase.auth.getUser().then(({ data }) => {
      setUser(data.user ?? null);
      onUserChange(data.user ?? null);
    });

    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        const nextUser = session?.user ?? null;
        setUser(nextUser);
        onUserChange(nextUser);
      }
    );

    return () => {
      listener.subscription.unsubscribe();
    };
  }, [onUserChange]);

  if (!supabase) {
    return null;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!supabase) return;

    setError(null);
    setMessage(null);
    setLoading(true);

    try {
      if (mode === "signup") {
        const { error: signUpError } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: { display_name: displayName.trim() || undefined },
          },
        });
        if (signUpError) throw signUpError;
        setMessage("Account created! If email confirmation is enabled, check your inbox.");
      } else {
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (signInError) throw signInError;
        setShowForm(false);
      }
      setPassword("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Authentication failed.");
    } finally {
      setLoading(false);
    }
  }

  async function handleSignOut() {
    if (!supabase) return;
    await supabase.auth.signOut();
    setMessage(null);
    setError(null);
  }

  if (user) {
    const label =
      (user.user_metadata?.display_name as string | undefined) ||
      user.email ||
      "Student";
    return (
      <div className="border-b bg-slate-100 px-6 py-2">
        <div className="mx-auto flex max-w-6xl items-center justify-between text-xs text-slate-700">
          <span>
            Signed in as <strong className="text-slate-900">{label}</strong> — Progress syncs automatically
          </span>
          <button
            type="button"
            onClick={() => void handleSignOut()}
            className="rounded-md border border-slate-300 bg-white px-2.5 py-1 font-medium text-slate-700 hover:bg-slate-50"
          >
            Sign Out
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="border-b bg-slate-100 px-6 py-2.5">
      <div className="mx-auto max-w-6xl">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-700">
          <span>
            Sign in to save your CEFR level and track completed lessons.
          </span>
          <button
            type="button"
            onClick={() => setShowForm((s) => !s)}
            className="rounded-md bg-slate-900 px-3 py-1 font-medium text-white hover:bg-slate-800"
          >
            {showForm ? "Close" : "Sign In / Sign Up"}
          </button>
        </div>

        {showForm && (
          <form
            onSubmit={handleSubmit}
            className="mt-3 flex flex-wrap items-center gap-2 rounded-lg border bg-white p-3"
          >
            <div className="flex gap-1 rounded-md bg-slate-100 p-0.5 text-xs">
              <button
                type="button"
                onClick={() => setMode("login")}
                className={`rounded px-2.5 py-1 font-medium ${
                  mode === "login" ? "bg-white text-slate-900 shadow-sm" : "text-slate-600"
                }`}
              >
                Log In
              </button>
              <button
                type="button"
                onClick={() => setMode("signup")}
                className={`rounded px-2.5 py-1 font-medium ${
                  mode === "signup" ? "bg-white text-slate-900 shadow-sm" : "text-slate-600"
                }`}
              >
                Sign Up
              </button>
            </div>

            {mode === "signup" && (
              <input
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Your name"
                className="rounded-md border border-slate-300 px-2.5 py-1.5 text-xs focus:border-blue-600 focus:outline-none"
              />
            )}

            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Email"
              className="rounded-md border border-slate-300 px-2.5 py-1.5 text-xs focus:border-blue-600 focus:outline-none"
            />
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Password (min 6 chars)"
              className="rounded-md border border-slate-300 px-2.5 py-1.5 text-xs focus:border-blue-600 focus:outline-none"
            />
            <button
              type="submit"
              disabled={loading}
              className="rounded-md bg-blue-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-50"
            >
              {loading ? "Please wait..." : mode === "signup" ? "Create Account" : "Log In"}
            </button>

            {error && <span className="w-full text-xs text-red-600">{error}</span>}
            {message && <span className="w-full text-xs text-emerald-700">{message}</span>}
          </form>
        )}
      </div>
    </div>
  );
}
