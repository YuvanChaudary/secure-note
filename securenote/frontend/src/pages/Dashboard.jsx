import React, { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import { decrypt, deriveKey } from "../crypto/crypto";
import { getAccessToken, getPasswordMemory, getSaltMemory } from "./Login";

export default function Dashboard() {
  const navigate = useNavigate();
  const [notes, setNotes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [decryptedById, setDecryptedById] = useState({});
  const [decryptingId, setDecryptingId] = useState(null);
  const [liveRisk, setLiveRisk] = useState("LOW");
  const [liveEvent, setLiveEvent] = useState("monitoring");
  const [socketConnected, setSocketConnected] = useState(false);

  const fetchNotes = useCallback(async () => {
    setLoading(true);
    setError("");

    const token = getAccessToken();
    if (!token) {
      setError("Session expired. Please login again.");
      setLoading(false);
      return;
    }

    try {
      const apiBaseUrl = import.meta.env.VITE_API_BASE_URL || "http://localhost:8000";
      const response = await fetch(`${apiBaseUrl}/notes/list`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();
      if (!response.ok) {
        setError(data.detail || "Failed to fetch notes");
        return;
      }

      setNotes(Array.isArray(data) ? data : []);
    } catch (err) {
      setError("Failed to fetch notes");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchNotes();
  }, [fetchNotes]);

  useEffect(() => {
    const apiBaseUrl = import.meta.env.VITE_API_BASE_URL || "http://localhost:8000";
    const wsUrl = apiBaseUrl.replace("http://", "ws://").replace("https://", "wss://");
    const socket = new WebSocket(`${wsUrl}/ws/security`);

    socket.onopen = () => {
      setSocketConnected(true);
      socket.send(JSON.stringify({ event: "client_subscribed" }));
    };

    socket.onmessage = async (messageEvent) => {
      try {
        const payload = JSON.parse(messageEvent.data);
          if (payload.event && payload.event !== "threat_detected") {
            setLiveEvent(String(payload.event));
          }
          if (payload.risk && payload.risk !== "HIGH") {
        }

        // Keep dashboard data fresh after real-time security events.
        await fetchNotes();
      } catch (err) {
        setError("Received invalid security stream message.");
      }
    };

    socket.onerror = () => {
      setSocketConnected(false);
      setError("Live security stream unavailable.");
    };

    socket.onclose = () => {
      setSocketConnected(false);
    };

    return () => {
      if (socket.readyState === WebSocket.OPEN) {
        socket.close();
      }
    };
  }, [fetchNotes]);

  const handleDecrypt = async (note) => {
    const token = getAccessToken();
    if (!token) {
      setError("Session expired. Please login again.");
      return;
    }

    try {
      setDecryptingId(note.id);
      setError("");

      let tCipher = note.title_cipher;
      let bCipher = note.body_cipher;
      if (tCipher && tCipher.startsWith('"') && tCipher.endsWith('"')) {
        try { tCipher = JSON.parse(tCipher); } catch (e) {}
      }
      if (bCipher && bCipher.startsWith('"') && bCipher.endsWith('"')) {
        try { bCipher = JSON.parse(bCipher); } catch (e) {}
      }

      const passwordKey = getPasswordMemory() || token;
      const salt = getSaltMemory();
      if (!salt) {
        setError("Missing encryption salt. Please login again.");
        return;
      }
      const key = await deriveKey(passwordKey, salt);
      const title = await decrypt(tCipher, key);
      const body = await decrypt(bCipher, key);

      setDecryptedById((prev) => ({
        ...prev,
        [note.id]: { title, body },
      }));
    } catch (err) {
      setError("Unable to decrypt this note with current session key.");
    } finally {
      setDecryptingId(null);
    }
  };

  const handleLogout = () => {
    navigate("/login");
  };

  const riskBadgeClass =
    liveRisk === "HIGH"
      ? "bg-red-500/20 text-red-200 border-red-400"
      : liveRisk === "MEDIUM"
      ? "bg-amber-500/20 text-amber-100 border-amber-300"
      : "bg-emerald-500/20 text-emerald-100 border-emerald-300";

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-900 to-slate-800 px-4 py-10">
      <div className="mx-auto max-w-5xl space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-3xl font-bold text-white">Encrypted Notes</h1>
          <button
            type="button"
            onClick={handleLogout}
            className="rounded bg-red-600 px-4 py-2 font-semibold text-white transition hover:bg-red-500"
          >
            Logout
          </button>
        </div>

        <div className="rounded border border-slate-600 bg-slate-800/70 p-4">
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-sm font-bold tracking-widest text-slate-200">
              LIVE SECURITY STATUS
            </span>
            <span className="text-xs text-slate-400">
              {socketConnected ? "connected" : "disconnected"}
            </span>
            <span className={`rounded border px-3 py-1 text-xs font-bold ${riskBadgeClass}`}>
              {liveRisk}
            </span>
          </div>
          <p className="mt-2 text-sm text-slate-300">last_event: {liveEvent}</p>
        </div>

        {error && (
          <div className="rounded border border-red-500 bg-red-500/20 px-4 py-3 text-red-200">
            {error}
          </div>
        )}

        {loading ? (
          <div className="rounded border border-slate-700 bg-slate-800/60 p-5 text-slate-300">
            Loading encrypted notes...
          </div>
        ) : notes.length === 0 ? (
          <div className="rounded border border-slate-700 bg-slate-800/60 p-5 text-slate-300">
            No notes found.
          </div>
        ) : (
          <ul className="space-y-3">
            {notes.map((note) => {
              const decrypted = decryptedById[note.id];
              return (
                <li
                  key={note.id}
                  className="rounded border border-slate-700 bg-slate-800/60 p-4"
                >
                  <button
                    type="button"
                    onClick={() => handleDecrypt(note)}
                    className="mb-3 rounded bg-blue-600 px-3 py-1.5 text-sm font-semibold text-white transition hover:bg-blue-500"
                    disabled={decryptingId === note.id}
                  >
                    {decryptingId === note.id ? "Decrypting..." : "Decrypt"}
                  </button>

                  <p className="text-xs text-slate-400">id: {note.id}</p>
                  <p className="truncate text-sm text-slate-200">
                    title_cipher: {note.title_cipher}
                  </p>
                  <p className="truncate text-sm text-slate-200">
                    body_cipher: {note.body_cipher}
                  </p>

                  {decrypted && (
                    <div className="mt-3 rounded border border-emerald-600/50 bg-emerald-900/20 p-3">
                      <p className="text-sm font-semibold text-emerald-200">
                        title: {decrypted.title}
                      </p>
                      <p className="mt-1 text-sm text-emerald-100">{decrypted.body}</p>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
