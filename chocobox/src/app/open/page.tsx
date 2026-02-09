'use client';

import * as React from "react";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Chip } from "@/components/ui/Chip";
import { Input } from "@/components/ui/Input";

function extractBoxId(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;

  try {
    const url = new URL(trimmed);
    const parts = url.pathname.split("/").filter(Boolean);
    const boxIndex = parts.indexOf("box");
    if (boxIndex !== -1 && parts[boxIndex + 1]) {
      return parts[boxIndex + 1];
    }
    if (parts.length > 0) {
      return parts[parts.length - 1];
    }
  } catch {
    const segments = trimmed.split("/").filter(Boolean);
    const boxIndex = segments.indexOf("box");
    if (boxIndex !== -1 && segments[boxIndex + 1]) {
      return segments[boxIndex + 1];
    }
    if (segments.length === 1) {
      return segments[0];
    }
    if (segments.length > 1) {
      return segments[segments.length - 1];
    }
  }

  return null;
}

export default function OpenPage() {
  const router = useRouter();
  const [input, setInput] = useState("");
  const [error, setError] = useState<string | null>(null);

  const handleOpen = () => {
    const id = extractBoxId(input);
    if (!id) {
      setError("Please paste a valid ChocoBox link or id.");
      return;
    }
    setError(null);
    router.push(`/box/${id}`);
  };

  return (
    <main className="min-h-screen bg-[var(--color-semantic-bg)] px-[var(--space-base-lg)] py-[var(--space-base-xl)]">
      <div className="mx-auto flex max-w-xl flex-col gap-[var(--space-base-lg)]">
        <header className="flex flex-col gap-[var(--space-base-xs)]">
          <Chip className="self-start bg-[var(--color-semantic-surfaceAlt)]">
            Open a ChocoBox
          </Chip>
          <h1 className="font-heading text-2xl text-[var(--color-semantic-text)]">
            Open your box
          </h1>
          <p className="font-body text-sm text-[var(--color-semantic-textMuted)]">
            Paste the link you received, or just the box id, and we&apos;ll
            take you there.
          </p>
        </header>

        <Card className="flex flex-col gap-[var(--space-base-md)]">
          <label className="font-body text-xs text-[var(--color-semantic-text)]">
            ChocoBox link or id
          </label>
          <Input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="https://example.com/box/abc123 or abc123"
          />
          {error && (
            <p className="font-body text-xs text-[var(--color-semantic-brandStrong)]">
              {error}
            </p>
          )}
          <div className="mt-[var(--space-base-sm)] flex justify-end">
            <Button variant="primary" onClick={handleOpen}>
              Go to box
            </Button>
          </div>
        </Card>
      </div>
    </main>
  );
}

