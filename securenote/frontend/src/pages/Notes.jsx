import React, { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import Sidebar from "../components/Sidebar";
import { decrypt, deriveKey } from "../crypto/crypto";
import { getAccessToken, getPasswordMemory, getSaltMemory } from "./Login";

export default function Notes() {
  const navigate = useNavigate();
  const [notes, setNotes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [decryptedById, setDecryptedById] = useState({});
  const [decryptingId, setDecryptingId] = useState(null);
  const [liveRisk, setLiveRisk] = useState("LOW");
  const [liveEvent, setLiveEvent] = useState("monitoring");
  const [socketConnected, setSocketConnected] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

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

    setDecryptingId(note.id);

    try {
      const passwordKey = getPasswordMemory() || token; // Fallback to token if somehow empty
      const salt = getSaltMemory();
      if (!salt) {
        setError("Missing encryption salt. Please login again.");
        return;
      }
      const key = await deriveKey(passwordKey, salt);

      // Handle cases where cipher text is accidentally double-JSON stringified
      let tCipher = note.title_cipher;
      let bCipher = note.body_cipher;
      if (tCipher && tCipher.startsWith('"') && tCipher.endsWith('"')) {
        try { tCipher = JSON.parse(tCipher); } catch (e) {}
      }
      if (bCipher && bCipher.startsWith('"') && bCipher.endsWith('"')) {
        try { bCipher = JSON.parse(bCipher); } catch (e) {}
      }

      const title = await decrypt(tCipher, key);
      const body = await decrypt(bCipher, key);

      setDecryptedById((prev) => ({
        ...prev,
        [note.id]: { title, body },
      }));
    } catch (err) {
      setError("Failed to decrypt note");
    } finally {
      setDecryptingId(null);
    }
  };

  return (
    <div className="flex h-screen bg-slate-950">
      <Sidebar />
      <main className="ml-64 flex-1 overflow-auto">
        <div className="p-8">
          {/* Header */}
          <div className="mb-8 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <div>
              <h1 className="text-4xl font-bold text-white mb-2">Encrypted Notes</h1>
              <p className="text-slate-400">All notes are encrypted with zero-knowledge encryption</p>
            </div>
            
            <div className="flex gap-4 items-center w-full md:w-auto">
              <input 
                type="text" 
                placeholder="Search decrypted notes..." 
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="px-4 py-2 bg-slate-800 border border-slate-700 rounded text-white focus:outline-none focus:border-blue-500 w-full md:w-64"
              />
              <button
                onClick={() => navigate("/editor")}
                className="bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2 px-6 rounded-lg transition whitespace-nowrap"
              >
                + New Note
              </button>
            </div>
          </div>

          {/* Live Security Status */}
          <div
            className={`mb-6 p-4 rounded-lg border ${
              liveRisk === "HIGH"
                ? "bg-red-900 border-red-700 text-red-100"
                : liveRisk === "MEDIUM"
                ? "bg-yellow-900 border-yellow-700 text-yellow-100"
                : "bg-green-900 border-green-700 text-green-100"
            }`}
          >
            <div className="flex items-center space-x-3">
              <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 20 20">
                <path
                  fillRule="evenodd"
                  d="M10 18a8 8 0 100-16 8 8 0 000 16zM7.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-2.293 2.293a1 1 0 101.414 1.414L10 11.414l2.293 2.293a1 1 0 001.414-1.414L11.414 10l2.293-2.293a1 1 0 00-1.414-1.414L10 8.586 7.707 7.293z"
                  clipRule="evenodd"
                />
              </svg>
              <div>
                <p className="font-semibold">
                  LIVE SECURITY STATUS{" "}
                  <span className={socketConnected ? "text-green-300" : "text-red-300"}>
                    {socketConnected ? "connected" : "disconnected"}
                  </span>
                </p>
                <p className="text-sm">
                  {liveEvent} • Risk Level: <span className="font-bold">{liveRisk}</span>
                </p>
              </div>
            </div>
          </div>

          {/* Error Message */}
          {error && (
            <div className="mb-6 p-4 bg-red-900 border border-red-700 rounded-lg text-red-200">
              {error}
            </div>
          )}

          {/* Notes List */}
          {loading ? (
            <div className="text-center text-slate-300">Loading notes...</div>
          ) : notes.length === 0 ? (
            <div className="text-center p-12 bg-slate-800 rounded-lg border border-slate-700">
              <svg className="w-16 h-16 mx-auto text-slate-500 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
              <p className="text-slate-400 text-lg">No notes found</p>
              <p className="text-slate-500 text-sm">Create your first encrypted note</p>
              <button
                onClick={() => navigate("/editor")}
                className="mt-4 bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2 px-6 rounded-lg transition"
              >
                Create Note
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {notes.filter(note => {
                const decNode = decryptedById[note.id];
                if (!searchQuery) return true;
                if (decNode && (decNode.title.toLowerCase().includes(searchQuery.toLowerCase()) || decNode.body.toLowerCase().includes(searchQuery.toLowerCase()))) return true;
                return note.id.toString().includes(searchQuery);
              }).map((note) => (
                <div key={note.id} className="bg-slate-800 rounded-lg p-4 border border-slate-700 hover:border-slate-600 transition">
                  <h3 className="text-white font-semibold mb-2 truncate">{decryptedById[note.id] ? decryptedById[note.id].title : "Encrypted Note"}</h3>
                  <div className="mb-4">
                    {decryptedById[note.id] ? (
                      <p className="text-slate-300 text-sm line-clamp-3">{decryptedById[note.id].body}</p>
                    ) : (
                      <p className="text-slate-500 text-sm italic">Encrypted content</p>
                    )}
                  </div>
                  <div className="flex space-x-2">
                    <button
                      onClick={() => handleDecrypt(note)}
                      disabled={decryptingId === note.id}
                      className="flex-1 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-600 text-white font-semibold py-2 px-3 rounded transition text-sm"
                    >
                      {decryptingId === note.id ? "Decrypting..." : decryptedById[note.id] ? "Decrypted" : "Decrypt"}
                    </button>
                    <button
                      onClick={() => navigate(`/editor/${note.id}`)}
                      className="flex-1 bg-slate-700 hover:bg-slate-600 text-white font-semibold py-2 px-3 rounded transition text-sm"
                    >
                      Edit
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
