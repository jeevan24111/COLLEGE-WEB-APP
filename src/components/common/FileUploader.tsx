"use client";

import { UploadCloud, X, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";

interface FileUploaderProps {
  files: File[];
  onFilesChange: (files: File[]) => void;
  accept?: string;
  maxFiles?: number;
  label?: string;
}

export function FileUploader({
  files,
  onFilesChange,
  accept = ".pdf,.png,.jpg,.jpeg,.txt",
  maxFiles = 3,
  label = "Attach reference or submission files (PDF, PNG, JPG, TXT, max 10MB)",
}: FileUploaderProps) {
  const handleSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const picked = Array.from(e.target.files ?? []);
    if (picked.length === 0) return;
    onFilesChange([...files, ...picked].slice(0, maxFiles));
    e.target.value = "";
  };

  return (
    <div className="space-y-2">
      <label className="flex cursor-pointer flex-col items-center justify-center rounded-md border border-dashed border-input bg-muted/30 px-4 py-5 text-center transition-colors hover:bg-muted/60">
        <UploadCloud className="mb-1.5 h-6 w-6 text-muted-foreground" />
        <span className="text-xs font-medium text-foreground">{label}</span>
        <span className="mt-0.5 text-[11px] text-muted-foreground">
          Up to {maxFiles} file(s)
        </span>
        <input
          type="file"
          className="sr-only"
          accept={accept}
          multiple={maxFiles > 1}
          onChange={handleSelect}
        />
      </label>

      {files.length > 0 ? (
        <ul className="space-y-1.5">
          {files.map((file, idx) => (
            <li
              key={`${file.name}-${idx}`}
              className="flex items-center justify-between rounded-md border bg-background px-3 py-1.5 text-xs"
            >
              <span className="flex items-center gap-2 truncate">
                <FileText className="h-3.5 w-3.5 shrink-0 text-primary" />
                <span className="truncate font-medium">{file.name}</span>
                <span className="text-muted-foreground">
                  ({Math.max(1, Math.round(file.size / 1024))} KB)
                </span>
              </span>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="h-6 w-6"
                aria-label={`Remove ${file.name}`}
                onClick={() => onFilesChange(files.filter((_, i) => i !== idx))}
              >
                <X className="h-3.5 w-3.5" />
              </Button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

