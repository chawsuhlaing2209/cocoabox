'use client';

import * as React from "react";
import { useState } from "react";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Chip } from "@/components/ui/Chip";
import { Input } from "@/components/ui/Input";
import type { CreateSendBoxResult } from "@/lib/db";
import { createSendBox } from "@/lib/db";
import { addOwnerBoxId } from "@/lib/owner";

type WizardStep = 1 | 2 | 3 | 4 | 5;

interface SlotDesign {
  slotIndex: number;
  designId: number;
  message: string;
}

export default function SendPage() {
  const [step, setStep] = useState<WizardStep>(1);
  const [boxDesign, setBoxDesign] = useState<number>(1);
  const [wrapDesign, setWrapDesign] = useState<number>(1);
  const [count, setCount] = useState<number>(3);
  const [slots, setSlots] = useState<SlotDesign[]>(() =>
    Array.from({ length: 3 }, (_, i) => ({
      slotIndex: i,
      designId: (i % 3) + 1,
      message: "",
    })),
  );
  const [lockType, setLockType] = useState<"two_channel" | "hold">(
    "two_channel",
  );
  const [generatedCocoaCode, setGeneratedCocoaCode] = useState<string>(() =>
    String(Math.floor(1000 + Math.random() * 9000)),
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [result, setResult] = useState<CreateSendBoxResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const updateCount = (nextCount: number) => {
    const clamped = Math.min(9, Math.max(1, nextCount));
    setCount(clamped);
    setSlots((prev) => {
      const nextSlots = [...prev];
      if (clamped > prev.length) {
        for (let i = prev.length; i < clamped; i += 1) {
          nextSlots.push({
            slotIndex: i,
            designId: (i % 3) + 1,
            message: "",
          });
        }
      } else if (clamped < prev.length) {
        nextSlots.length = clamped;
      }
      return nextSlots.map((slot, index) => ({ ...slot, slotIndex: index }));
    });
  };

  const nextStep = () => setStep((s) => (s < 4 ? ((s + 1) as WizardStep) : s));
  const previousStep = () => setStep((s) => (s > 1 ? ((s - 1) as WizardStep) : s));

  const handleCreate = async () => {
    setIsSubmitting(true);
    setError(null);
    try {
      if (lockType === "two_channel" && !generatedCocoaCode) {
        setGeneratedCocoaCode(String(Math.floor(1000 + Math.random() * 9000)));
      }

      const payload = {
        boxDesign,
        wrapDesign,
        chocolates: slots.map((slot) => ({
          slotIndex: slot.slotIndex,
          designId: slot.designId,
          message: slot.message.trim(),
        })),
        lock: {
          type: lockType,
          cocoaCode: lockType === "two_channel" ? generatedCocoaCode : undefined,
        } as const,
      };

      const created = await createSendBox(payload);
      setResult(created);
      addOwnerBoxId(created.boxId);
      setStep(5);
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
        // Silent failure; keep UI gentle.
      }
    }
  };

  const stepLabel = (current: WizardStep) => {
    switch (current) {
      case 1:
        return "Box & wrap";
      case 2:
        return "Chocolates";
      case 3:
        return "Messages";
      case 4:
        return "Lock";
      case 5:
        return "Links";
    }
  };

  return (
    <main className="min-h-screen bg-[var(--color-semantic-bg)] px-[var(--space-base-lg)] py-[var(--space-base-xl)]">
      <div className="mx-auto flex max-w-3xl flex-col gap-[var(--space-base-lg)]">
        <header className="flex flex-col gap-[var(--space-base-xs)]">
          <Chip className="self-start bg-[var(--color-semantic-surfaceAlt)]">
            Send a ChocoBox
          </Chip>
          <h1 className="font-heading text-2xl text-[var(--color-semantic-text)]">
            Fill your box
          </h1>
          <p className="font-body text-sm text-[var(--color-semantic-textMuted)]">
            Choose a box, tuck in a few chocolates, and we&apos;ll give you a
            link to share.
          </p>
        </header>

        <Card className="flex flex-col gap-[var(--space-base-lg)]">
          <div className="flex items-center justify-between gap-[var(--space-base-sm)]">
            <div className="flex items-center gap-[var(--space-base-sm)]">
              <Chip>{`Step ${step} of 4`}</Chip>
              <span className="font-body text-xs text-[var(--color-semantic-textMuted)]">
                {stepLabel(step)}
              </span>
            </div>
          </div>

          {step === 1 && (
            <section className="flex flex-col gap-[var(--space-base-md)]">
              <div>
                <h2 className="font-heading text-sm text-[var(--color-semantic-text)]">
                  Choose a box
                </h2>
                <p className="font-body text-xs text-[var(--color-semantic-textMuted)]">
                  Pick a box style and wrapping. You can change this later.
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
                      Soft chocolate mix
                    </span>
                  </button>
                ))}
              </div>

              <div className="mt-[var(--space-base-md)]">
                <h2 className="font-heading text-sm text-[var(--color-semantic-text)]">
                  Choose a wrap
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
                        Gentle paper & ribbon
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </section>
          )}

          {step === 2 && (
            <section className="flex flex-col gap-[var(--space-base-md)]">
              <div>
                <h2 className="font-heading text-sm text-[var(--color-semantic-text)]">
                  Chocolates in your box
                </h2>
                <p className="font-body text-xs text-[var(--color-semantic-textMuted)]">
                  Choose how many chocolates you&apos;d like to tuck inside
                  (1–9).
                </p>
              </div>

              <div className="flex items-center gap-[var(--space-base-sm)]">
                <label className="font-body text-xs text-[var(--color-semantic-text)]">
                  Count
                </label>
                <Input
                  type="number"
                  min={1}
                  max={9}
                  value={count}
                  onChange={(e) =>
                    updateCount(parseInt(e.target.value || "1", 10))
                  }
                  className="max-w-[80px]"
                />
              </div>

              <div className="grid gap-[var(--space-base-sm)] sm:grid-cols-3">
                {slots.map((slot) => (
                  <button
                    key={slot.slotIndex}
                    type="button"
                    onClick={() =>
                      setSlots((prev) =>
                        prev.map((existing) =>
                          existing.slotIndex === slot.slotIndex
                            ? {
                                ...existing,
                                designId:
                                  existing.designId === 3
                                    ? 1
                                    : existing.designId + 1,
                              }
                            : existing,
                        ),
                      )
                    }
                    className="flex flex-col items-center justify-center rounded-[var(--radius-base-md)] border-[var(--border-base-thin)] border-[color:var(--color-semantic-outline)] bg-[var(--color-semantic-surfaceAlt)] px-[var(--space-base-md)] py-[var(--space-base-sm)] text-xs font-body"
                  >
                    <span className="font-heading text-sm">
                      {`Slot ${slot.slotIndex + 1}`}
                    </span>
                    <span className="text-[var(--color-semantic-textMuted)]">
                      {`Design ${slot.designId}`}
                    </span>
                  </button>
                ))}
              </div>
            </section>
          )}

          {step === 3 && (
            <section className="flex flex-col gap-[var(--space-base-md)]">
              <div>
                <h2 className="font-heading text-sm text-[var(--color-semantic-text)]">
                  Write your messages
                </h2>
                <p className="font-body text-xs text-[var(--color-semantic-textMuted)]">
                  One note per chocolate. Short, kind, and up to 300 characters.
                </p>
              </div>

              <div className="flex flex-col gap-[var(--space-base-sm)] max-h-[320px] overflow-y-auto pr-1">
                {slots.map((slot, index) => {
                  const remaining = 300 - slot.message.length;
                  return (
                    <div
                      key={slot.slotIndex}
                      className="flex flex-col gap-[var(--space-base-xs)] rounded-[var(--radius-base-md)] bg-[var(--color-semantic-surfaceAlt)] p-[var(--space-base-sm)]"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-heading text-xs text-[var(--color-semantic-text)]">
                          {`Chocolate ${index + 1}`}
                        </span>
                        <span className="font-body text-[10px] text-[var(--color-semantic-textMuted)]">
                          {remaining} characters left
                        </span>
                      </div>
                      <textarea
                        value={slot.message}
                        maxLength={300}
                        onChange={(e) =>
                          setSlots((prev) =>
                            prev.map((existing) =>
                              existing.slotIndex === slot.slotIndex
                                ? { ...existing, message: e.target.value }
                                : existing,
                            ),
                          )
                        }
                        className="min-h-[72px] w-full resize-none rounded-[var(--radius-base-md)] border-[var(--border-base-thin)] border-[color:var(--color-semantic-outline)] bg-[var(--color-semantic-surface)] px-[var(--space-base-sm)] py-[var(--space-base-xs)] font-body text-xs text-[var(--color-semantic-text)] placeholder:text-[var(--color-semantic-textMuted)] outline-none focus:shadow-[var(--shadow-semantic-focus)] focus:border-[color:var(--color-semantic-brand)]"
                        placeholder="A small, gentle note for this piece."
                      />
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {step === 4 && (
            <section className="flex flex-col gap-[var(--space-base-md)]">
              <div>
                <h2 className="font-heading text-sm text-[var(--color-semantic-text)]">
                  Choose how this box unlocks
                </h2>
                <p className="font-body text-xs text-[var(--color-semantic-textMuted)]">
                  You can share a short cocoa code, or ask them to simply hold
                  the box.
                </p>
              </div>

              <div className="grid gap-[var(--space-base-sm)] sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => {
                    setLockType("two_channel");
                    if (!generatedCocoaCode) {
                      setGeneratedCocoaCode(
                        String(Math.floor(1000 + Math.random() * 9000)),
                      );
                    }
                  }}
                  className={`flex flex-col items-start gap-[var(--space-base-xs)] rounded-[var(--radius-base-md)] border-[var(--border-base-thin)] border-[color:var(--color-semantic-outline)] bg-[var(--color-semantic-surfaceAlt)] px-[var(--space-base-md)] py-[var(--space-base-sm)] text-left ${
                    lockType === "two_channel"
                      ? "shadow-[var(--shadow-semantic-focus)]"
                      : ""
                  }`}
                >
                  <span className="font-heading text-sm text-[var(--color-semantic-text)]">
                    Two-channel cocoa code
                  </span>
                  <span className="font-body text-xs text-[var(--color-semantic-textMuted)]">
                    We&apos;ll generate a 4-digit cocoa code for you to share
                    separately.
                  </span>
                  {lockType === "two_channel" && (
                    <span className="mt-[var(--space-base-xs)] rounded-[var(--radius-base-pill)] bg-[var(--color-semantic-surface)] px-[var(--space-base-sm)] py-[var(--space-base-xs)] font-mono text-sm text-[var(--color-semantic-brandStrong)]">
                      {generatedCocoaCode}
                    </span>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => setLockType("hold")}
                  className={`flex flex-col items-start gap-[var(--space-base-xs)] rounded-[var(--radius-base-md)] border-[var(--border-base-thin)] border-[color:var(--color-semantic-outline)] bg-[var(--color-semantic-surface)] px-[var(--space-base-md)] py-[var(--space-base-sm)] text-left ${
                    lockType === "hold"
                      ? "shadow-[var(--shadow-semantic-focus)]"
                      : ""
                  }`}
                >
                  <span className="font-heading text-sm text-[var(--color-semantic-text)]">
                    Hold to open
                  </span>
                  <span className="font-body text-xs text-[var(--color-semantic-textMuted)]">
                    No code at all. They&apos;ll simply press and hold when
                    they&apos;re ready.
                  </span>
                </button>
              </div>
            </section>
          )}

          {step === 5 && result && (
            <section className="flex flex-col gap-[var(--space-base-md)]">
              <div>
                <h2 className="font-heading text-sm text-[var(--color-semantic-text)]">
                  Your ChocoBox is ready
                </h2>
                <p className="font-body text-xs text-[var(--color-semantic-textMuted)]">
                  Share this single link. This device will be recognized as the
                  sender, and everyone else will open it as a receiver.
                </p>
              </div>

              <div className="flex flex-col gap-[var(--space-base-sm)]">
                <div className="flex flex-col gap-[var(--space-base-xs)] rounded-[var(--radius-base-md)] bg-[var(--color-semantic-surfaceAlt)] p-[var(--space-base-sm)]">
                  <span className="font-body text-xs font-medium text-[var(--color-semantic-text)]">
                    Share this link
                  </span>
                  <span className="font-body text-[10px] text-[var(--color-semantic-textMuted)]">
                    This device is recognized as the sender. Anyone else can
                    open the box as a receiver with the same link.
                  </span>
                  <div className="flex flex-col gap-[var(--space-base-xs)] sm:flex-row sm:items-center">
                    <span className="font-mono text-xs text-[var(--color-semantic-textMuted)] break-all">
                      {result.receiverLink}
                    </span>
                    <Button
                      variant="secondary"
                      className="sm:ml-auto sm:flex-none"
                      onClick={() => copyToClipboard(result.receiverLink)}
                    >
                      Copy
                    </Button>
                  </div>
                </div>

                {lockType === "two_channel" && result.cocoaCode && (
                  <div className="mt-[var(--space-base-sm)] rounded-[var(--radius-base-md)] bg-[var(--color-semantic-surfaceAlt)] p-[var(--space-base-sm)]">
                    <span className="font-body text-xs text-[var(--color-semantic-textMuted)]">
                      Cocoa code to share separately:
                    </span>
                    <span className="ml-[var(--space-base-sm)] font-mono text-sm text-[var(--color-semantic-brandStrong)]">
                      {result.cocoaCode}
                    </span>
                  </div>
                )}
              </div>
            </section>
          )}

          {error && (
            <p className="font-body text-xs text-[var(--color-semantic-brandStrong)]">
              {error}
            </p>
          )}

          <div className="mt-[var(--space-base-sm)] flex items-center justify-between gap-[var(--space-base-sm)]">
            <div className="flex gap-[var(--space-base-xs)]">
              {step > 1 && step <= 4 && (
                <Button variant="ghost" onClick={previousStep}>
                  Back
                </Button>
              )}
            </div>
            {step < 4 && (
              <Button variant="primary" onClick={nextStep}>
                Next
              </Button>
            )}
            {step === 4 && (
              <Button
                variant="primary"
                onClick={handleCreate}
                disabled={isSubmitting}
              >
                {isSubmitting ? "Creating..." : "Create ChocoBox"}
              </Button>
            )}
          </div>
        </Card>
      </div>
    </main>
  );
}

