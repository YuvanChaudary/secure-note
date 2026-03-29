import React from "react";

export default function NotesList({ notes, onSelectNote }) {
  if (!notes || notes.length === 0) {
    return (
      <div className="text-center py-12">
        <p className="text-slate-400">No notes yet. Create your first note!</p>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {notes.map((note) => (
        <div
          key={note.id}
          onClick={() => onSelectNote(note.id)}
          className="bg-slate-600 hover:bg-slate-500 p-4 rounded cursor-pointer transition border border-slate-500"
        >
          <h3 className="font-semibold text-slate-100">{note.title || "Untitled"}</h3>
          <p className="text-slate-400 text-sm">
            {new Date(note.created_at).toLocaleDateString()}
          </p>
        </div>
      ))}
    </div>
  );
}
