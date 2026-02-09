'use client';

import * as React from "react";
import { useState } from "react";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Chip } from "@/components/ui/Chip";
import { Input } from "@/components/ui/Input";
import type { CreateReceiveBoxResult } from "@/lib/db";
import { createReceiveBox } from "@/lib/db";
import { addOwnerBoxId } from "@/lib/owner";

export default function ReceivePage() {
  const [boxDesign, setBoxDesign] = useState<number>(1);
  const [wrapDesign, setWrapDesign] = useState<number>(1);
  const [slots, setSlots] = useState<number>(6);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [result, setResult] = useState<CreateReceiveBoxResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleCreate = async () => {
    setIsSubmitting(true);
    setError(null);
    try {
      const clampedSlots = Math.min(9, Math.max(1, slots));
      const created = await createReceiveBox({
        boxDesign,
        wrapDesign,
        slots: clampedSlots,
      });
      setResult(created);
      addOwnerBoxId(created.boxId);
    } catch (e) {
      const message =
        e instanceof Error ? e.message : "Something went wrong creating the box.";
      setError(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const copyToClipboard = async (text: string) => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        return;
      }
      throw new Error("Clipboard API unavailable");
    } catch {
      try {
        const textarea = document.createElement("textarea");
        textarea.value = text;
        textarea.setAttribute("readonly", "true");
        textarea.style.position = "fixed";
        textarea.style.opacity = "0";
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand("copy");
        document.body.removeChild(textarea);
      } catch {
        // Silent failure
      }
    }
  };

  return (
    <main className="min-h-screen bg-[var(--color-semantic-bg)] px-[var(--space-base-lg)] py-[var(--space-base-xl)]">
      <div className="mx-auto flex max-w-3xl flex-col gap-[var(--space-base-lg)]">
        <header className="flex flex-col gap-[var(--space-base-xs)]">
          <Chip className="self-start bg-[var(--color-semantic-surfaceAlt)]">
            Receive a ChocoBox
          </Chip>
          <h1 className="font-heading text-2xl text-[var(--color-semantic-text)]">
            Set up your box
          </h1>
          <p className="font-body text-sm text-[var(--color-semantic-textMuted)]">
            Create an empty box for others to quietly fill. You&apos;ll share a
            single link, and this device will recognize it as yours.
          </p>
        </header>

        <Card className="flex flex-col gap-[var(--space-base-lg)]">
          <section className="flex flex-col gap-[var(--space-base-md)]">
            <div>
              <h2 className="font-heading text-sm text-[var(--color-semantic-text)]">
                Box & wrap
              </h2>
              <p className="font-body text-xs text-[var(--color-semantic-textMuted)]">
                Choose a box and wrapping that feels like you.
              </p>
            </div>

            <div className="grid gap-[var(--space-base-sm)] sm:grid-cols-3">
              {[1, 2, 3].map((option) => (
                <button
                  key={option}
                  type="button"
                  onClick={() => setBoxDesign(option)}
                  className={`flex flex-col items-center justify-center rounded-[var(--radius-base-md)] border-[var(--border-base-thin)] border-[color:var(--color-semantic-outline)] bg-[var(--color-semantic-surfaceAlt)] px-[var(--space-base-md)] py-[var(--space-base-sm)] text-xs font-body ${
                    boxDesign === option
                      ? "shadow-[var(--shadow-semantic-focus)]"
                      : ""
                  }`}
                >
                  <span className="font-heading text-sm">{`Box ${option}`}</span>
                  <span className="text-[var(--color-semantic-textMuted)]">
                    Gentle assortment
                  </span>
                </button>
              ))}
            </div>

            <div className="mt-[var(--space-base-md)]">
              <h2 className="font-heading text-sm text-[var(--color-semantic-text)]">
                Wrap style
              </h2>
              <div className="mt-[var(--space-base-sm)] grid gap-[var(--space-base-sm)] sm:grid-cols-3">
                {[1, 2, 3].map((option) => (
                  <button
                    key={option}
                    type="button"
                    onClick={() => setWrapDesign(option)}
                    className={`flex flex-col items-center justify-center rounded-[var(--radius-base-md)] border-[var(--border-base-thin)] border-[color:var(--color-semantic-outline)] bg-[var(--color-semantic-surface)] px-[var(--space-base-md)] py-[var(--space-base-sm)] text-xs font-body ${
                      wrapDesign === option
                        ? "shadow-[var(--shadow-semantic-focus)]"
                        : ""
                    }`}
                  >
                    <span className="font-heading text-sm">{`Wrap ${option}`}</span>
                    <span className="text-[var(--color-semantic-textMuted)]">
                      Soft paper & sticker
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </section>

          <section className="flex flex-col gap-[var(--space-base-md)]">
            <div className="flex items-center gap-[var(--space-base-sm)]">
              <div className="flex flex-col">
                <span className="font-heading text-sm text-[var(--color-semantic-text)]">
                  How many chocolates?
                </span>
                <span className="font-body text-xs text-[var(--color-semantic-textMuted)]">
                  Up to 9 little notes can be tucked inside.
                </span>
              </div>
              <Input
                type="number"
                min={1}
                max={9}
                value={slots}
                onChange={(e) =>
                  setSlots(
                    Math.min(
                      9,
                      Math.max(1, parseInt(e.target.value || "1", 10)),
                    ),
                  )
                }
                className="ml-auto w-[80px]"
              />
            </div>
          </section>

          {error && (
            <p className="font-body text-xs text-[var(--color-semantic-brandStrong)]">
              {error}
            </p>
          )}

          <div className="flex items-center justify-end">
            <Button
              variant="primary"
              onClick={handleCreate}
              disabled={isSubmitting}
            >
              {isSubmitting ? "Creating..." : "Create receive link"}
            </Button>
          </div>

          {result && (
            <section className="mt-[var(--space-base-md)] flex flex-col gap-[var(--space-base-sm)]">
              <div className="flex flex-col gap-[var(--space-base-xs)] rounded-[var(--radius-base-md)] bg-[var(--color-semantic-surfaceAlt)] p-[var(--space-base-sm)]">
                <span className="font-body text-xs font-medium text-[var(--color-semantic-text)]">
                  Share this link
                </span>
                <span className="font-body text-[10px] text-[var(--color-semantic-textMuted)]">
                  This device opens as the owner. Anyone else can add chocolates
                  with the same link.
                </span>
                <div className="flex flex-col gap-[var(--space-base-xs)] sm:flex-row sm:items-center">
                  <span className="font-mono text-xs text-[var(--color-semantic-textMuted)] break-all">
                    {result.receiveLink}
                  </span>
                  <Button
                    variant="secondary"
                    className="sm:ml-auto sm:flex-none"
                    onClick={() => copyToClipboard(result.receiveLink)}
                  >
                    Copy
                  </Button>
                </div>
              </div>
            </section>
          )}
        </Card>
      </div>
    </main>
  );
}

