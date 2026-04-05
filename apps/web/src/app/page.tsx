"use client";

import { useCallback, useEffect, useState } from "react";
import { apiUrl } from "@/lib/api";

type Health = { status: string; service: string };

type FileAsset = {
  id: string;
  bucket: string;
  key: string;
  originalName: string;
  mimeType: string | null;
  createdAt: string;
};

export default function Home() {
  const [health, setHealth] = useState<Health | null>(null);
  const [healthError, setHealthError] = useState<string | null>(null);
  const [files, setFiles] = useState<FileAsset[]>([]);
  const [filesError, setFilesError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadMessage, setUploadMessage] = useState<string | null>(null);

  const loadHealth = useCallback(async () => {
    setHealthError(null);
    try {
      const res = await fetch(apiUrl("/api/health"));
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      setHealth((await res.json()) as Health);
    } catch (e) {
      setHealth(null);
      setHealthError(e instanceof Error ? e.message : "Request failed");
    }
  }, []);

  const loadFiles = useCallback(async () => {
    setFilesError(null);
    try {
      const res = await fetch(apiUrl("/api/storage/files"));
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      setFiles((await res.json()) as FileAsset[]);
    } catch (e) {
      setFiles([]);
      setFilesError(e instanceof Error ? e.message : "Request failed");
    }
  }, []);

  useEffect(() => {
    void loadHealth();
    void loadFiles();
  }, [loadHealth, loadFiles]);

  async function onUpload(formData: FormData) {
    setUploading(true);
    setUploadMessage(null);
    try {
      const res = await fetch(apiUrl("/api/storage/upload"), {
        method: "POST",
        body: formData,
      });
      if (!res.ok) {
        const text = await res.text();
        throw new Error(text || `HTTP ${res.status}`);
      }
      setUploadMessage("Upload saved.");
      await loadFiles();
    } catch (e) {
      setUploadMessage(e instanceof Error ? e.message : "Upload failed");
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100">
      <main className="mx-auto flex max-w-2xl flex-col gap-10 px-6 py-16">
        <header className="space-y-2">
          <p className="text-sm font-medium uppercase tracking-wide text-emerald-400/90">
            3D Product Configurator
          </p>
          <h1 className="text-3xl font-semibold tracking-tight">
            Stack overview
          </h1>
          <p className="text-zinc-400">
            PostgreSQL for data, AWS S3 for uploads. API runs on port 3001;
            copy{" "}
            <code className="rounded bg-zinc-800 px-1.5 py-0.5 text-sm">
              apps/web/.env.example
            </code>{" "}
            to{" "}
            <code className="rounded bg-zinc-800 px-1.5 py-0.5 text-sm">
              .env.local
            </code>
            .
          </p>
        </header>

        <section className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-6">
          <h2 className="mb-3 text-lg font-medium">API health</h2>
          {health && (
            <pre className="overflow-x-auto rounded-lg bg-zinc-950 p-4 text-sm text-emerald-300">
              {JSON.stringify(health, null, 2)}
            </pre>
          )}
          {healthError && (
            <p className="text-sm text-red-400">
              {healthError} — start the API with{" "}
              <code className="rounded bg-zinc-800 px-1">npm run start:api</code>{" "}
              from the repo root.
            </p>
          )}
          <button
            type="button"
            onClick={() => void loadHealth()}
            className="mt-4 rounded-lg border border-zinc-700 px-4 py-2 text-sm font-medium text-zinc-200 transition hover:bg-zinc-800"
          >
            Refresh
          </button>
        </section>

        <section className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-6">
          <h2 className="mb-3 text-lg font-medium">Upload to S3</h2>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const fd = new FormData(e.currentTarget);
              const file = fd.get("file");
              if (!file || typeof file === "string" || file.size === 0) {
                setUploadMessage("Choose a file first.");
                return;
              }
              const body = new FormData();
              body.append("file", file);
              await onUpload(body);
            }}
            className="flex flex-col gap-4 sm:flex-row sm:items-end"
          >
            <label className="flex flex-1 flex-col gap-2 text-sm">
              <span className="text-zinc-400">File</span>
              <input
                name="file"
                type="file"
                className="rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 file:mr-3 file:rounded file:border-0 file:bg-zinc-800 file:px-3 file:py-1.5 file:text-sm file:text-zinc-200"
              />
            </label>
            <button
              type="submit"
              disabled={uploading}
              className="rounded-lg bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-500 disabled:opacity-50"
            >
              {uploading ? "Uploading…" : "Upload"}
            </button>
          </form>
          {uploadMessage && (
            <p className="mt-3 text-sm text-zinc-300">{uploadMessage}</p>
          )}
        </section>

        <section className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-6">
          <div className="mb-3 flex items-center justify-between gap-4">
            <h2 className="text-lg font-medium">Stored metadata (PostgreSQL)</h2>
            <button
              type="button"
              onClick={() => void loadFiles()}
              className="rounded-lg border border-zinc-700 px-3 py-1.5 text-sm text-zinc-200 hover:bg-zinc-800"
            >
              Refresh list
            </button>
          </div>
          {filesError && (
            <p className="mb-3 text-sm text-amber-400/90">{filesError}</p>
          )}
          {files.length === 0 && !filesError ? (
            <p className="text-sm text-zinc-500">No files recorded yet.</p>
          ) : (
            <ul className="space-y-3">
              {files.map((f) => (
                <li
                  key={f.id}
                  className="rounded-lg border border-zinc-800 bg-zinc-950/80 px-4 py-3 text-sm"
                >
                  <div className="font-medium text-zinc-100">{f.originalName}</div>
                  <div className="mt-1 font-mono text-xs text-zinc-500">
                    s3://{f.bucket}/{f.key}
                  </div>
                  <div className="mt-1 text-xs text-zinc-600">
                    {new Date(f.createdAt).toLocaleString()}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </main>
    </div>
  );
}
