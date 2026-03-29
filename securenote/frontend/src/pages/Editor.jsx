import React, { useState, useRef, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";

import { deriveKey, encrypt, decrypt } from "../crypto/crypto";
import { getAccessToken, getPasswordMemory, getSaltMemory } from "./Login";

export default function Editor() {
  const navigate = useNavigate();
  const { id } = useParams();
  const [title, setTitle] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [encryptedNotes, setEncryptedNotes] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const editorRef = useRef(null);

  useEffect(() => {
    if (id) {
      loadNote(id);
    }
  }, [id]);

  const loadNote = async (noteId) => {
    setLoading(true);
    setError("");
    try {
      const token = getAccessToken();
      if (!token) {
        setError("Please login first.");
        return;
      }

      const apiBaseUrl = import.meta.env.VITE_API_BASE_URL || "http://localhost:8000";
      const response = await fetch(`${apiBaseUrl}/notes/${noteId}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        throw new Error("Failed to fetch note");
      }

      const data = await response.json();
      
      const passwordKey = getPasswordMemory();
      if (!passwordKey) {
        throw new Error("Missing encryption key. Please login again.");
      }
      const salt = getSaltMemory();
      if (!salt) {
        throw new Error("Missing encryption salt. Please login again.");
      }
      const key = await deriveKey(passwordKey, salt);
      
      // Handle legacy string JSON array formatting or raw string arrays
      let parsedTitleCipher, parsedBodyCipher;
      try {
        parsedTitleCipher = typeof data.title_cipher === "string" ? JSON.parse(data.title_cipher) : data.title_cipher;
        parsedBodyCipher = typeof data.body_cipher === "string" ? JSON.parse(data.body_cipher) : data.body_cipher;
      } catch (e) {
        parsedTitleCipher = data.title_cipher;
        parsedBodyCipher = data.body_cipher;
      }

      const decryptedTitle = await decrypt(parsedTitleCipher, key);
      const decryptedBody = await decrypt(parsedBodyCipher, key);

      setTitle(decryptedTitle);
      if (editorRef.current) {
        editorRef.current.innerHTML = decryptedBody;
      }
    } catch (err) {
      console.error(err);
      setError("Failed to load or decrypt note");
    } finally {
      setLoading(false);
    }
  };

  const templates = {
    blank: "",
    meeting: "<h2>Meeting Notes</h2><ul><li>Date: </li><li>Attendees: </li><li>Agenda: </li></ul>",
    todo: "<h2>Todo List</h2><ul><li>[ ] Task 1</li><li>[ ] Task 2</li></ul>",
  };

  const handleApplyTemplate = (e) => {
    const templateKey = e.target.value;
    if (templateKey && editorRef.current) {
      editorRef.current.innerHTML = templates[templateKey];
    }
  };

  const execCmd = (command, value = null) => {
    document.execCommand(command, false, value);
  };

  const handleSave = async () => {
    setError("");
    setSuccess("");

    const body = editorRef.current ? editorRef.current.innerHTML : "";

    if (!title.trim() || !body.trim()) {
      setError("Title and body are required.");
      return;
    }

    const token = getAccessToken();
    if (!token) {
      setError("Please login first.");
      return;
    }

    try {
      setLoading(true);

      const passwordKey = getPasswordMemory();
      if (!passwordKey) {
        setError("Missing encryption key. Please login again.");
        return;
      }
      const salt = getSaltMemory();
      if (!salt) {
        setError("Missing encryption salt. Please login again.");
        return;
      }
      const key = await deriveKey(passwordKey, salt);
      const titleCipher = await encrypt(title, key);
      const bodyCipher = await encrypt(body, key);

      const apiBaseUrl = import.meta.env.VITE_API_BASE_URL || "http://localhost:8000";
      
      const url = id ? `${apiBaseUrl}/notes/${id}` : `${apiBaseUrl}/notes/save`;
      const method = id ? "PUT" : "POST";

      const response = await fetch(url, {
        method: method,
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          title_cipher: titleCipher,
          body_cipher: bodyCipher,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        setError(data.detail || "Failed to save note");
        return;
      }

      if (!id) {
        const saved = {
          id: data.note_id,
          title_cipher: titleCipher,
          body_cipher: bodyCipher,
          raw_title: title, // For demo filtering
        };
        setEncryptedNotes((prev) => [saved, ...prev]);
        navigate(`/editor/${data.note_id}`);
      }

      setSuccess(id ? "Note updated successfully." : "Encrypted note saved.");
    } catch (err) {
      setError(err.message || "Failed to encrypt and save note");
    } finally {
      setLoading(false);
    }
  };

  const handleNewPage = () => {
    navigate("/editor");
    setTitle("");
    if (editorRef.current) {
      editorRef.current.innerHTML = "";
    }
    setSuccess("");
    setError("");
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-900 to-slate-800 px-4 py-10">
      <div className="mx-auto max-w-4xl space-y-6">
        <div className="flex justify-between items-center">
          <h1 className="text-3xl font-bold text-white">Advanced Editor</h1>
          <button onClick={() => navigate("/notes")} className="text-blue-400 hover:text-blue-300">
            Back to Notes
          </button>
        </div>

        {error && (
          <div className="rounded border border-red-500 bg-red-500/20 px-4 py-3 text-red-200">
            {error}
          </div>
        )}

        {success && (
          <div className="rounded border border-green-500 bg-green-500/20 px-4 py-3 text-green-200">
            {success}
          </div>
        )}

        <div className="flex flex-col md:flex-row gap-4 items-center bg-slate-800 p-4 rounded border border-slate-700">
          <button
            onClick={handleNewPage}
            className="bg-blue-600 hover:bg-blue-500 text-white font-bold py-2 px-4 rounded"
          >
            New Page +
          </button>
          
          <select
            onChange={handleApplyTemplate}
            className="bg-slate-700 border border-slate-600 text-white px-4 py-2 rounded focus:outline-none focus:border-blue-400"
          >
            <option value="">Choose Template...</option>
            <option value="blank">Blank Page</option>
            <option value="meeting">Meeting Notes</option>
            <option value="todo">Todo List</option>
          </select>
          
          <div className="flex-1">
            <input
              type="text"
              placeholder="Search local notes..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-slate-700 border border-slate-600 text-white px-4 py-2 rounded focus:outline-none focus:border-blue-400"
            />
          </div>
        </div>

        <div className="rounded border border-slate-600 bg-slate-700/50 p-6 space-y-4">
          <div>
            <label className="mb-2 block text-sm font-semibold text-slate-200">Title</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Note title"
              className="w-full rounded border border-slate-500 bg-slate-800 px-4 py-2 text-white outline-none focus:border-blue-400"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-semibold text-slate-200">Content</label>
            
            {/* Toolbar */}
            <div className="flex flex-wrap gap-2 mb-2 bg-slate-800 p-2 rounded border border-slate-600">
              <button title="Bold" onClick={() => execCmd('bold')} className="px-3 py-1 bg-slate-700 hover:bg-slate-600 text-white rounded font-bold">B</button>
              <button title="Italic" onClick={() => execCmd('italic')} className="px-3 py-1 bg-slate-700 hover:bg-slate-600 text-white rounded italic">I</button>
              <button title="Underline" onClick={() => execCmd('underline')} className="px-3 py-1 bg-slate-700 hover:bg-slate-600 text-white rounded underline">U</button>
              <button title="Erase Format" onClick={() => execCmd('removeFormat')} className="px-3 py-1 bg-slate-700 hover:bg-slate-600 text-white rounded">Erase</button>
              
              <select onChange={(e) => execCmd('fontSize', e.target.value)} className="bg-slate-700 text-white rounded px-2">
                <option value="">Size</option>
                <option value="1">Small</option>
                <option value="3">Normal</option>
                <option value="5">Large</option>
                <option value="7">Huge</option>
              </select>

              <select onChange={(e) => execCmd('fontName', e.target.value)} className="bg-slate-700 text-white rounded px-2">
                <option value="">Font Style</option>
                <option value="Arial">Arial</option>
                <option value="Courier New">Courier New</option>
                <option value="Georgia">Georgia</option>
                <option value="Times New Roman">Times New Roman</option>
              </select>

              <select onChange={(e) => execCmd('hiliteColor', e.target.value)} className="bg-slate-700 text-white rounded px-2">
                <option value="">Highlight</option>
                <option value="yellow">Yellow</option>
                <option value="cyan">Cyan</option>
                <option value="lightgreen">Green</option>
                <option value="transparent">None</option>
              </select>
            </div>

            <div
              ref={editorRef}
              className="h-64 w-full rounded border border-slate-500 bg-slate-800 px-4 py-4 text-white outline-none focus:border-blue-400 overflow-y-auto"
              contentEditable={true}
              suppressContentEditableWarning={true}
              style={{ minHeight: '300px' }}
            ></div>
          </div>

          <button
            type="button"
            onClick={handleSave}
            disabled={loading}
            className="rounded bg-blue-600 px-6 py-2 font-semibold text-white transition hover:bg-blue-500 disabled:cursor-not-allowed disabled:bg-slate-600"
          >
            {loading ? "Saving..." : "Save"}
          </button>
        </div>

        <div className="rounded border border-slate-600 bg-slate-700/40 p-6">
          <h2 className="mb-3 text-lg font-semibold text-slate-100">Saved Session Notes</h2>
          {encryptedNotes.filter(n => !searchQuery || n.raw_title?.toLowerCase().includes(searchQuery.toLowerCase())).length === 0 ? (
            <p className="text-slate-300">No matching notes in this session.</p>
          ) : (
            <ul className="space-y-3">
              {encryptedNotes
                .filter(n => !searchQuery || n.raw_title?.toLowerCase().includes(searchQuery.toLowerCase()))
                .map((note) => (
                <li key={note.id} className="rounded border border-slate-600 bg-slate-800/60 p-3">
                  <p className="font-semibold text-slate-200">{note.raw_title}</p>
                  <p className="text-xs text-slate-400">ID: {note.id}</p>
                  <p className="truncate text-sm text-slate-500">title_cipher: {note.title_cipher}</p>
                  <p className="truncate text-sm text-slate-500">body_cipher: {note.body_cipher}</p>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
