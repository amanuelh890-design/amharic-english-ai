"use client";

import { useState } from "react";
import {
  CEFRLevel,
  PronunciationCoachResponse,
  coachPronunciation,
} from "@/lib/api";

interface PronunciationCoachProps {
  cefrLevel: CEFRLevel;
}

export default function PronunciationCoach({
  cefrLevel,
}: PronunciationCoachProps) {
  const [targetText, setTargetText] = useState("");
  const [spokenAttempt, setSpokenAttempt] = useState("");
  const [result, setResult] = useState<PronunciationCoachResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmedTarget = targetText.trim();
    if (!trimmedTarget) return;

    setError(null);
    setLoading(true);
    try {
      const res = await coachPronunciation({
        target_text: trimmedTarget,
        spoken_attempt: spokenAttempt.trim() || undefined,
        cefr_level: cefrLevel,
      });
      setResult(res);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Pronunciation coaching failed."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="rounded-xl border bg-white p-5 shadow-sm">
      <h2 className="text-base font-semibold text-slate-900">
        Pronunciation Coach
      </h2>
      <p className="text-xs text-slate-500">
        Get syllable breakdowns, mouth/tongue placement tips, and Amharic-specific guidance.
      </p>

      <form onSubmit={handleSubmit} className="mt-3 space-y-2.5">
        <input
          type="text"
          value={targetText}
          onChange={(e) => setTargetText(e.target.value)}
          placeholder="Target phrase (e.g., Thank you for the paper)"
          className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-amber-600 focus:outline-none"
        />
        <div className="flex gap-2">
          <input
            type="text"
            value={spokenAttempt}
            onChange={(e) => setSpokenAttempt(e.target.value)}
            placeholder="Optional: what you said (e.g., Sank you for the fafer)"
            className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-amber-600 focus:outline-none"
          />
          <button
            type="submit"
            disabled={loading}
            className="rounded-lg bg-amber-600 px-4 py-2 text-sm font-medium text-white hover:bg-amber-700 disabled:opacity-50"
          >
            {loading ? "Analyzing..." : "Coach Me"}
          </button>
        </div>
      </form>

      {error && (
        <div className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
          {error}
        </div>
      )}

      {result && (
        <div className="mt-4 space-y-2.5 rounded-lg border border-amber-200 bg-amber-50/70 p-4 text-sm text-slate-800">
          <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-amber-200 pb-2">
            <span className="font-semibold text-slate-900">
              {result.syllable_breakdown}
            </span>
            <span className="text-xs font-medium text-amber-800">
              {result.simple_pronunciation_guide}
            </span>
          </div>

          <div>
            <span className="font-semibold">Mouth &amp; Tongue (EN): </span>
            {result.mouth_tongue_tips_en}
          </div>
          <div>
            <span className="font-semibold">Mouth &amp; Tongue (AM): </span>
            {result.mouth_tongue_tips_am}
          </div>
          <div>
            <span className="font-semibold">Common Pitfall: </span>
            {result.common_amharic_speaker_pitfall}
          </div>
          <div>
            <span className="font-semibold">Feedback (EN): </span>
            {result.qualitative_feedback_en}
          </div>
          <div>
            <span className="font-semibold">Feedback (AM): </span>
            {result.qualitative_feedback_am}
          </div>
          <div className="rounded-md bg-white/80 p-2.5 text-xs">
            <span className="font-semibold text-amber-900">Practice Drill: </span>
            {result.practice_drill}
          </div>
        </div>
      )}
    </div>
  );
}
