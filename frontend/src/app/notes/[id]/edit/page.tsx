"use client";

import { useParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { Loading } from "@/components/loading";
import { NoteEditor } from "@/components/note-editor";
import { Workspace } from "@/components/workspace";
import { api, getErrorMessage, Note } from "@/lib/api";

function EditNote() {
  const { id } = useParams<{ id: string }>();
  const [note, setNote] = useState<Note | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    api
      .get<Note>(`/notes/${id}`)
      .then(({ data }) => setNote(data))
      .catch((reason: unknown) => setError(getErrorMessage(reason)));
  }, [id]);
  return (
    <Workspace>
      {error ? (
        <p role="alert" className="rounded-xl border border-[#EF4444]/30 bg-[#EF4444]/10 px-4 py-3 text-sm text-[#EF4444]">
          {error}
        </p>
      ) : note ? (
        <NoteEditor note={note} />
      ) : (
        <Loading label="Loading your note…" />
      )}
    </Workspace>
  );
}

export default function EditNotePage() {
  return (
    <Suspense fallback={<Loading label="Loading your note…" />}>
      <EditNote />
    </Suspense>
  );
}
