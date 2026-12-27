"use client";

import { useState } from "react";
import Link from "next/link";
import { Camera, Search, Upload } from "lucide-react";

import { runVisualProductSearch } from "@/lib/api/ai";
import type { VisualSearchResponse } from "@/types";

const MAX_BYTES = 5 * 1024 * 1024;
const ALLOWED_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

export function VisualSearchPanel() {
  const [file, setFile] = useState<File | null>(null);
  const [hint, setHint] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<VisualSearchResponse | null>(null);

  function handleFileChange(nextFile: File | null) {
    setError(null);
    if (!nextFile) {
      setFile(null);
      return;
    }
    if (!ALLOWED_TYPES.has(nextFile.type)) {
      setError("Please upload a JPG, PNG, or WEBP image.");
      setFile(null);
      return;
    }
    if (nextFile.size > MAX_BYTES) {
      setError("Image file size must be 5 MB or smaller.");
      setFile(null);
      return;
    }
    setFile(nextFile);
  }

  async function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    if (!file || loading) return;

    setLoading(true);
    setError(null);
    try {
      const response = await runVisualProductSearch(file, hint);
      setData(response);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Visual search failed. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <section
      aria-label="Visual Product Search"
      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
    >
      <div className="flex items-center gap-2.5">
        <div className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 text-slate-700">
          <Camera className="h-5 w-5" />
        </div>
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            Visual Product Search
          </h2>
          <p className="text-xs text-slate-500">
            Upload a product photo (JPG, PNG, WEBP up to 5 MB) to find similar in-stock items
          </p>
        </div>
      </div>

      <form onSubmit={handleSearch} className="mt-4 flex flex-col gap-3 sm:flex-row">
        <label className="flex flex-1 cursor-pointer items-center gap-2 rounded-xl border border-dashed border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-700 hover:border-amber-500">
          <Upload className="h-4 w-4 text-slate-500" />
          <span className="truncate">
            {file ? file.name : "Choose an image file..."}
          </span>
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="sr-only"
            onChange={(e) => handleFileChange(e.target.files?.[0] ?? null)}
          />
        </label>

        <input
          type="text"
          value={hint}
          onChange={(e) => setHint(e.target.value)}
          placeholder="Optional keyword hint (e.g. earbuds)"
          aria-label="Optional visual search hint"
          className="rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-amber-500 focus:outline-none sm:w-56"
        />

        <button
          type="submit"
          disabled={!file || loading}
          className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Search className="h-4 w-4" />
          {loading ? "Searching..." : "Find Similar"}
        </button>
      </form>

      {error ? (
        <p role="alert" className="mt-3 text-xs font-medium text-rose-600">
          {error}
        </p>
      ) : null}

      {data ? (
        <div className="mt-5">
          <p className="text-xs text-slate-500">
            Detected dominant color:{" "}
            <span className="font-semibold text-slate-800">
              {data.features.dominantColor}
            </span>{" "}
            ({data.features.width}×{data.features.height} {data.format})
          </p>

          {data.results.length === 0 ? (
            <p className="mt-3 text-sm text-slate-600">
              No closely matching in-stock products were found. Try adding a keyword hint.
            </p>
          ) : (
            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {data.results.map((item) => (
                <Link
                  key={item.id}
                  href={`/products/${item.slug}`}
                  className="rounded-xl border border-slate-200 p-3 transition hover:border-amber-500 hover:shadow-sm"
                >
                  <p className="text-xs text-slate-500">{item.category}</p>
                  <h3 className="mt-0.5 line-clamp-2 text-sm font-semibold text-slate-900">
                    {item.name}
                  </h3>
                  <p className="mt-2 text-sm font-bold text-slate-900">
                    ETB {item.price}
                  </p>
                </Link>
              ))}
            </div>
          )}
        </div>
      ) : null}
    </section>
  );
}
