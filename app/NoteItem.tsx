"use client"; // Necessary for useState and onClick

import { useState } from "react";
import { deleteNote, editNote } from "./actions";

export default function NoteItem({ note }: { note: any }) {
  const [isEditing, setIsEditing] = useState(false);
  const [tempText, setTempText] = useState(note.text);

  return (
    <div className="p-4 border rounded-lg shadow-sm bg-white flex flex-col gap-2 justify-between items-start group">
      <div className="flex flex-col gap-1 flex-1">
        <div className="flex items-center gap-2">
          <span className="text-xl">{note.category || "📝"}</span>
          <span className="text-xs font-bold uppercase tracking-widest text-blue-500">
            {note.summary || "New Note"}
          </span>
        </div>
        {/* <p className="text-gray-800">{note.text}</p> */}
      </div>
      {isEditing ? (
        <input
          className="focus:outline-none flex-1 p-1 border rounded text-black"
          value={tempText}
          onChange={(e) => setTempText(e.target.value)}
          onBlur={async () => {
            await editNote(note._id, tempText);
            setIsEditing(false);
          }}
          autoFocus
        />
      ) : (
        <p className="text-gray-800">{note.text}</p>
      )}

      <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
        <button
          onClick={() => setIsEditing(!isEditing)}
          className="text-sm text-gray-500 hover:text-blue-600"
        >
          {isEditing ? "Save" : "Edit"}
        </button>
        <button
          onClick={() => deleteNote(note._id.toString())}
          className="text-sm text-gray-500 hover:text-red-600"
        >
          Delete
        </button>
      </div>
    </div>
  );
}
