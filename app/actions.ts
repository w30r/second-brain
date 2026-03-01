// app/actions.ts
"use server"; // This is the magic flag!

import clientPromise from "lib/mongodb";
import { ObjectId } from "mongodb";
import { revalidatePath } from "next/cache";
import { google } from "@ai-sdk/google";
import { embed, generateText } from "ai";

// export async function addNote(formData: FormData) {
//   const text = formData.get("noteContent") as string;
//   if (!text) return;

//   const client = await clientPromise;
//   const db = client.db("second-brain");

//   await db.collection("notes").insertOne({
//     text,
//     createdAt: new Date(),
//   });

//   // This tells Next.js: "The data changed, refresh the page UI!"
//   revalidatePath("/");
// }

export async function addNote(formData: FormData) {
  const text = formData.get("noteContent") as string;
  if (!text) return;

  // --- NEW: THE AI PART ---
  const { text: aiAnalysis } = await generateText({
    model: google("gemini-2.5-flash"), // Flash is the free/fast one
    prompt: `Analyze this note: "${text}". 
             Provide a JSON response with:
             1. "summary": a 3-word summary.
             2. "category": one emoji that fits the topic.
             Return ONLY the JSON.`,
  });

  // Clean the AI response (it sometimes adds markdown blocks)
  const cleanJson = aiAnalysis.replace(/```json|```/g, "");
  const { summary, category } = JSON.parse(cleanJson);
  // -------------------------

  // 2. Generate the Vector Embedding (The "Meaning" of the text)
  const { embedding } = await embed({
    model: google.textEmbeddingModel("gemini-embedding-001"),
    value: text,
  });

  const client = await clientPromise;
  const db = client.db("second-brain");

  await db.collection("notes").insertOne({
    text,
    embedding, // Save this array of numbers!
    createdAt: new Date(),
    summary, // Save the AI-generated summary
    category, // Save the AI-generated category
  });

  revalidatePath("/");
}

export async function deleteNote(id: string) {
  const client = await clientPromise;
  const db = client.db("second-brain");
  await db.collection("notes").deleteOne({ _id: new ObjectId(id) });
  revalidatePath("/");
}

export async function deleteAllNotes() {
  const client = await clientPromise;
  const db = client.db("second-brain");
  await db.collection("notes").deleteMany({});
  revalidatePath("/");
}

export async function editNote(id: string, newText: string) {
  const client = await clientPromise;
  const db = client.db("second-brain");
  await db
    .collection("notes")
    .updateOne({ _id: new ObjectId(id) }, { $set: { text: newText } });
  revalidatePath("/");
}

export async function searchNotes(query: string) {
  const { embedding } = await embed({
    model: google.textEmbeddingModel("gemini-embedding-001"),
    value: query,
  });

  const client = await clientPromise;
  const db = client.db("second-brain");

  const results = await db
    .collection("notes")
    .aggregate([
      {
        $vectorSearch: {
          index: "second-brain-notes-index", // The name you gave it in Atlas
          path: "embedding",
          queryVector: embedding,
          numCandidates: 100,
          limit: 5,
        },
      },
    ])
    .toArray();

  return JSON.parse(JSON.stringify(results));
}

export async function getSemanticNotes(query?: string) {
  const client = await clientPromise;
  const db = client.db("second-brain");
  const collection = db.collection("notes");

  // If no query, just return all notes normally
  if (!query) {
    return await collection.find({}).sort({ createdAt: -1 }).toArray();
  }

  // 1. Turn the search query into a vector
  const { embedding } = await embed({
    model: google.textEmbeddingModel("gemini-embedding-001"),
    value: query,
  });

  // 2. Perform the Vector Search
  const results = await collection
    .aggregate([
      {
        $vectorSearch: {
          index: "second-brain-notes-index",
          path: "embedding",
          queryVector: embedding,
          numCandidates: 100,
          limit: 10,
        },
      },
      {
        $addFields: {
          score: { $meta: "vectorSearchScore" }, // Get the similarity score
        },
      },
      {
        $match: {
          score: { $gte: 0.8 }, // 🔥 ONLY show results that are at least 60% relevant
        },
      },
    ])
    .toArray();

  const filtered = results.filter((r) => (r.score || 0) > 0.8);

  return JSON.parse(JSON.stringify(filtered));
}

export async function askBrain(question: string) {
  // 1. Get relevant context from your notes using the search logic we just built
  const relevantNotes = await getSemanticNotes(question);

  // 2. Format those notes into a string for the AI to read
  const context = relevantNotes.map((n: any) => `- ${n.text}`).join("\n");

  // 3. Send the context + question to Gemini
  const { text: answer } = await generateText({
    model: google("gemini-1.5-flash"),
    system: `You are a personal assistant. Answer the user's question using ONLY the provided context from their notes. 
             If the answer isn't in the notes, say "I don't have information on that in your brain."
             Context: \n${context}`,
    prompt: question,
  });

  return answer;
}
