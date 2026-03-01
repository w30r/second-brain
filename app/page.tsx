// app/page.tsx
import clientPromise from "lib/mongodb";
import { addNote, deleteAllNotes, getSemanticNotes } from "./actions";
import NoteItem from "./NoteItem"; // Import our client component
import SearchBar from "./SearchBar"; // Import the SearchBar component
import { Suspense } from "react";

export default async function Home({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q } = await searchParams;
  const notes = await getSemanticNotes(q);
  const client = await clientPromise;
  const db = client.db("second-brain");
  // const notes = await db
  //   .collection("notes")
  //   .find({})
  //   .sort({ createdAt: -1 })
  //   .toArray();

  console.log(notes);

  return (
    <div className="p-8 max-w-2xl mx-auto font-sans">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold">🧠 Second Brain</h1>
        {notes.length > 0 && (
          <form action={deleteAllNotes}>
            <button className="text-xs text-red-400 hover:text-red-600 uppercase tracking-wider">
              Clear All
            </button>
          </form>
        )}
      </div>
      <div className="w-full">
        <Suspense fallback={<div>Loading Search...</div>}>
          <SearchBar />
        </Suspense>
      </div>
      {/* <div className="mt-4 p-4 mb-4 bg-blue-50 border border-blue-100 rounded-xl">
        <p className="text-xs font-bold text-blue-600 uppercase mb-2">
          AI Insights
        </p>
        <p className="text-sm text-gray-700 italic">
          {q
            ? `Ask me about "${q}"...`
            : "Search for a topic to see AI insights."}
        </p>
      </div> */}

      <form action={addNote} className="mb-8 flex gap-2">
        <input
          name="noteContent"
          placeholder="Capture a thought..."
          className="focus:outline-none flex-1 p-4 border rounded-2xl text-black outline-blue-500"
          required
          autoComplete="off"
        />
        <button
          type="submit"
          className="bg-blue-600 text-white px-4 py-2 rounded-2xl hover:bg-blue-700"
        >
          Save
        </button>
      </form>

      <div className="space-y-4">
        {notes.length === 0 ? (
          <p className="text-center text-gray-400 mt-10">
            Your brain is empty. Feed it.
          </p>
        ) : (
          notes.map((note: any) => (
            // Pass the data to our interactive component
            <NoteItem
              key={note._id.toString()}
              note={JSON.parse(JSON.stringify(note))}
            />
          ))
        )}
      </div>
    </div>
  );
}
