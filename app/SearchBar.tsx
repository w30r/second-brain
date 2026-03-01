"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useTransition } from "react";

export default function SearchBar() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();

  function handleSearch(term: string) {
    const params = new URLSearchParams(searchParams);
    if (term) {
      params.set("q", term);
    } else {
      params.delete("q");
    }

    // Update the URL without a full page reload
    startTransition(() => {
      router.replace(`/?${params.toString()}`);
    });
  }

  return (
    <div className="relative mb-6">
      <input
        className="w-full p-3 pl-10 rounded-xl border border-gray-200 text-black focus:ring-2 focus:ring-blue-500 outline-none transition-all"
        placeholder="Search your brain (e.g., 'ideas for dinner' or 'work notes')"
        defaultValue={searchParams.get("q")?.toString()}
        onChange={(e) => handleSearch(e.target.value)}
      />
      {isPending && (
        <div className="absolute right-3 top-3  text-blue-500 text-sm">
          Loading...
        </div>
      )}
    </div>
  );
}
