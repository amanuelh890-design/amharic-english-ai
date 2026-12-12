"use client";

import { useEffect, useRef, useState } from "react";
import { CEFRLevel, TeachingMode } from "@/lib/api";
import { MicCaptureHandle, PcmPlayer, startMicCapture } from "@/lib/audio";

interface LiveVoiceTutorProps {
  cefrLevel: CEFRLevel;
  mode: TeachingMode;
  lessonTopic?: string;
}

type ConnectionState = "idle" | "connecting" | "live" | "error";

const WS_BASE = process.env.NEXT_PUBLIC_WS_BASE_URL || "ws://127.0.0.1:8000";

export default function LiveVoiceTutor({
  cefrLevel,
  mode,
  lessonTopic,
}: LiveVoiceTutorProps) {
  const [status, setStatus] = useState<ConnectionState>("idle");
  const [muted, setMuted] = useState(false);
  const [turns, setTurns] = useState<string[]>([]);
  const [currentTurn, setCurrentTurn] = useState<string>("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const wsRef = useRef<WebSocket | null>(null);
  const micRef = useRef<MicCaptureHandle | null>(null);
  const playerRef = useRef<PcmPlayer | null>(null);
  const mutedRef = useRef(false);
  const currentTurnRef = useRef("");
  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    mutedRef.current = muted;
  }, [muted]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [turns, currentTurn]);

  async function stopMediaAndSocket() {
    if (micRef.current) {
      await micRef.current.stop();
      micRef.current = null;
    }
    if (wsRef.current) {
      const ws = wsRef.current;
      wsRef.current = null;
      if (ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify({ action: "stop" }));
      }
      ws.close();
    }
    if (playerRef.current) {
      await playerRef.current.close();
      playerRef.current = null;
    }
  }

  useEffect(() => {
    return () => {
      void stopMediaAndSocket();
    };
  }, []);

  async function startSession() {
    setErrorMsg(null);
    setTurns([]);
    setCurrentTurn("");
    currentTurnRef.current = "";
    setStatus("connecting");

    try {
      const player = new PcmPlayer(24000);
      playerRef.current = player;

      const ws = new WebSocket(`${WS_BASE}/api/v1/ws/live`);
      wsRef.current = ws;

      ws.onopen = () => {
        ws.send(
          JSON.stringify({
            action: "start",
            cefr_level: cefrLevel,
            mode,
            lesson_topic: lessonTopic,
            voice_name: "Puck",
          })
        );
      };

      ws.onmessage = async (event) => {
        const msg = JSON.parse(event.data as string);

        if (msg.type === "ready") {
          setStatus("live");
          try {
            micRef.current = await startMicCapture((pcmBuffer) => {
              if (!mutedRef.current && ws.readyState === WebSocket.OPEN) {
                ws.send(pcmBuffer);
              }
            });
          } catch (micErr) {
            setErrorMsg(
              micErr instanceof Error
                ? `Microphone error: ${micErr.message}`
                : "Could not access microphone."
            );
            setStatus("error");
            await stopMediaAndSocket();
          }
        } else if (msg.type === "audio_chunk" && msg.data_b64) {
          player.playBase64Chunk(msg.data_b64);
        } else if (msg.type === "assistant_transcript" && msg.text) {
          currentTurnRef.current += msg.text;
          setCurrentTurn(currentTurnRef.current);
        } else if (msg.type === "turn_complete") {
          const completed = currentTurnRef.current.trim();
          if (completed) {
            setTurns((prev) => [...prev, completed]);
          }
          currentTurnRef.current = "";
          setCurrentTurn("");
        } else if (msg.type === "interrupted") {
          player.resetQueue();
        } else if (msg.type === "error") {
          setErrorMsg(msg.detail || "Live session error.");
          setStatus("error");
          await stopMediaAndSocket();
        }
      };

      ws.onerror = () => {
        setErrorMsg("WebSocket connection failed. Is FastAPI running?");
        setStatus("error");
      };

      ws.onclose = () => {
        void stopMediaAndSocket();
        setStatus((prev) => (prev === "error" ? "error" : "idle"));
      };
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to start voice.");
      setStatus("error");
      await stopMediaAndSocket();
    }
  }

  async function stopSession() {
    await stopMediaAndSocket();
    setStatus("idle");
  }

  return (
    <div className="rounded-xl border border-indigo-200 bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            Live Voice Teacher (Real-Time)
          </h2>
          <p className="text-xs text-slate-500">
            Speak in English or Amharic — powered by Gemini Live
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span
            className={`rounded-full px-2.5 py-1 text-xs font-medium ${
              status === "live"
                ? "bg-emerald-100 text-emerald-800"
                : status === "connecting"
                ? "bg-amber-100 text-amber-800"
                : status === "error"
                ? "bg-red-100 text-red-700"
                : "bg-slate-100 text-slate-600"
            }`}
          >
            {status === "live"
              ? muted
                ? "Live (Muted)"
                : "Live — Listening"
              : status === "connecting"
              ? "Connecting..."
              : status === "error"
              ? "Error"
              : "Offline"}
          </span>

          {status === "live" ? (
            <>
              <button
                type="button"
                onClick={() => setMuted((m) => !m)}
                className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                {muted ? "Unmute" : "Mute"}
              </button>
              <button
                type="button"
                onClick={() => void stopSession()}
                className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-red-700"
              >
                End Session
              </button>
            </>
          ) : (
            <button
              type="button"
              disabled={status === "connecting"}
              onClick={() => void startSession()}
              className="rounded-lg bg-indigo-600 px-4 py-1.5 text-xs font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
            >
              Start Voice Session
            </button>
          )}
        </div>
      </div>

      {errorMsg && (
        <div className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
          {errorMsg}
        </div>
      )}

      <div
        ref={scrollRef}
        className="mt-3 h-36 space-y-2 overflow-y-auto rounded-lg border bg-slate-50 p-3 text-sm text-slate-800"
      >
        {turns.length === 0 && !currentTurn ? (
          <span className="text-slate-500">
            Click &quot;Start Voice Session&quot;, allow microphone access, and
            say &quot;Hello!&quot; or &quot;ሰላም!&quot;
          </span>
        ) : (
          <>
            {turns.map((turn, idx) => (
              <div
                key={idx}
                className="rounded-lg border bg-white px-3 py-2 whitespace-pre-wrap"
              >
                <span className="mr-1.5 text-xs font-semibold text-indigo-700">
                  Teacher:
                </span>
                {turn}
              </div>
            ))}
            {currentTurn && (
              <div className="rounded-lg border border-indigo-200 bg-indigo-50/60 px-3 py-2 whitespace-pre-wrap">
                <span className="mr-1.5 text-xs font-semibold text-indigo-700">
                  Teacher:
                </span>
                {currentTurn}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
