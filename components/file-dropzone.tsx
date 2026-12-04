"use client";

import * as React from "react";
import { FileCheck2, Loader2, UploadCloud, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface FileDropzoneProps {
  title: string;
  description?: string;
  /** Comma-separated extensions, e.g. ".html,.htm" */
  accept?: string;
  onFileSelect: (file: File) => void;
  onClear?: () => void;
  /** Shows a loader and blocks new uploads while the file is being processed */
  loading?: boolean;
  /** Step shown under the loader, e.g. "Processing rows..." */
  loadingText?: string;
  className?: string;
}

function formatSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function FileDropzone({
  title,
  description,
  accept = ".html,.htm",
  onFileSelect,
  onClear,
  loading = false,
  loadingText = "Processing file...",
  className,
}: FileDropzoneProps) {
  const inputRef = React.useRef<HTMLInputElement>(null);
  const [file, setFile] = React.useState<File | null>(null);
  const [isDragging, setIsDragging] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const extensions = accept
    .split(",")
    .map((ext) => ext.trim().toLowerCase())
    .filter(Boolean);

  const handleFile = (selected: File | undefined) => {
    if (!selected || loading) return;
    const name = selected.name.toLowerCase();
    if (extensions.length && !extensions.some((ext) => name.endsWith(ext))) {
      setError(`Unsupported file. Please upload a ${extensions.join(" or ")} file.`);
      return;
    }
    setError(null);
    setFile(selected);
    onFileSelect(selected);
  };

  const clear = (e: React.MouseEvent) => {
    e.stopPropagation();
    setFile(null);
    setError(null);
    if (inputRef.current) inputRef.current.value = "";
    onClear?.();
  };

  return (
    <div className={cn("space-y-2", className)}>
      <div
        role="button"
        tabIndex={loading ? -1 : 0}
        aria-busy={loading}
        aria-disabled={loading}
        aria-label={`${title}: drop a file here or press Enter to browse`}
        onClick={() => !loading && inputRef.current?.click()}
        onKeyDown={(e) => {
          if (loading) return;
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            inputRef.current?.click();
          }
        }}
        onDragOver={(e) => {
          e.preventDefault();
          if (!loading) setIsDragging(true);
        }}
        onDragLeave={(e) => {
          e.preventDefault();
          setIsDragging(false);
        }}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragging(false);
          handleFile(e.dataTransfer.files?.[0]);
        }}
        className={cn(
          "group relative flex min-h-44 cursor-pointer flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed p-6 text-center transition-colors outline-none",
          "focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px]",
          loading
            ? "cursor-wait border-primary/50 bg-primary/5"
            : isDragging
            ? "border-primary bg-primary/5"
            : file
              ? "border-emerald-500/50 bg-emerald-500/5"
              : "border-border hover:border-muted-foreground/50 hover:bg-muted/30",
          error && "border-destructive/60"
        )}
      >
        <input
          ref={inputRef}
          type="file"
          accept={accept}
          className="hidden"
          onChange={(e) => handleFile(e.target.files?.[0])}
        />

        {loading ? (
          <div role="status" aria-live="polite" className="flex flex-col items-center gap-3">
            <div className="flex size-12 items-center justify-center rounded-full bg-primary/10">
              <Loader2 className="size-6 animate-spin text-primary" />
            </div>
            <div className="space-y-1">
              <p className="text-sm font-medium">{loadingText}</p>
              {file && (
                <p className="max-w-full break-all text-xs text-muted-foreground">
                  {file.name}
                </p>
              )}
            </div>
          </div>
        ) : file ? (
          <>
            <div className="flex size-12 items-center justify-center rounded-full bg-emerald-500/10">
              <FileCheck2 className="size-6 text-emerald-500" />
            </div>
            <div className="space-y-1">
              <p className="max-w-full break-all text-sm font-medium">{file.name}</p>
              <p className="text-xs text-muted-foreground">
                {formatSize(file.size)} · Click or drop to replace
              </p>
            </div>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={clear}
              className="absolute top-2 right-2 size-7 text-muted-foreground"
              aria-label="Remove file"
            >
              <X className="size-4" />
            </Button>
          </>
        ) : (
          <>
            <div
              className={cn(
                "flex size-12 items-center justify-center rounded-full bg-muted transition-transform",
                isDragging ? "scale-110" : "group-hover:scale-105"
              )}
            >
              <UploadCloud className="size-6 text-muted-foreground" />
            </div>
            <div className="space-y-1">
              <p className="text-sm font-medium">{title}</p>
              <p className="text-xs text-muted-foreground">
                {isDragging ? (
                  "Release to upload"
                ) : (
                  <>
                    Drag & drop or{" "}
                    <span className="font-medium text-foreground underline underline-offset-4">
                      browse
                    </span>{" "}
                    · {extensions.join(", ")}
                  </>
                )}
              </p>
              {description && (
                <p className="text-xs text-muted-foreground/80">{description}</p>
              )}
            </div>
          </>
        )}
      </div>
      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  );
}
