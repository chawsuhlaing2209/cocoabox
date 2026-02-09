'use client';

import * as React from "react";
import { use as usePromise, useEffect, useMemo, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Chip } from "@/components/ui/Chip";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import {
  addAnonymousChocolate,
  bloomChocolate,
  claimUnlock,
  getBox,
  markBoxOpened,
  openChocolate,
  type AccessLock,
  type Box,
  type Chocolate,
  type LockInputTwoChannel,
} from "@/lib/db";
import { isOwnerBox } from "@/lib/owner";

interface BoxPageParams {
  id: string;
}

interface BoxPageProps {
  params: Promise<BoxPageParams>;
}

type UnlockState = "idle" | "submitting" | "unlocked";

export default function BoxPage({ params }: BoxPageProps) {
  const { id: boxId } = usePromise(params);
  const router = useRouter();
  const pathname = usePathname();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [box, setBox] = useState<Box | null>(null);
  const [lock, setLock] = useState<AccessLock | null>(null);
  const [chocolates, setChocolates] = useState<Chocolate[]>([]);
  const [isOwnerView, setIsOwnerView] = useState(false);

  const [unlockState, setUnlockState] = useState<UnlockState>("idle");
  const [unlockError, setUnlockError] = useState<string | null>(null);
  const [cocoaCodeInput, setCocoaCodeInput] = useState("");

  const [selectedChocolate, setSelectedChocolate] = useState<Chocolate | null>(
    null,
  );
  const [isMessageModalOpen, setIsMessageModalOpen] = useState(false);

  const [bloomingId, setBloomingId] = useState<string | null>(null);
  const holdTimeoutRef = useRef<number | null>(null);
  const bloomTimeoutRef = useRef<number | null>(null);
  const bloomTriggeredRef = useRef<boolean>(false);
  const [contributionSlot, setContributionSlot] = useState<number | null>(null);
  const [contributionDesign, setContributionDesign] = useState<number>(1);
  const [contributionMessage, setContributionMessage] = useState("");
  const [contributionError, setContributionError] = useState<string | null>(null);
  const [contributionSaving, setContributionSaving] = useState(false);

  useEffect(() => {
    setIsOwnerView(isOwnerBox(boxId));
  }, [boxId]);

  useEffect(() => {
    const fetchBox = async () => {
      setLoading(true);
      setError(null);
      try {
        const result = await getBox(boxId);
        if (!result.box) {
          setError("We couldn’t find a box with that id.");
          setBox(null);
          setLock(null);
          setChocolates([]);
        } else {
          setBox(result.box);
          setLock(result.lock);
          setChocolates(result.chocolates);
          if (result.lock?.claimed_at) {
            setUnlockState("unlocked");
          }
        }
      } catch (e) {
        const message =
          e instanceof Error ? e.message : "Something went wrong loading this box.";
        setError(message);
      } finally {
        setLoading(false);
      }
    };

    void fetchBox();
  }, [boxId]);

  const hasLock = !!lock;
  const isLocked = hasLock && unlockState !== "unlocked";

  const flowerStatus = useMemo(() => {
    if (!box) return "bud";
    const bloomCount = box.bloom_count ?? 0;
    if (bloomCount <= 0) return "bud";
    if (bloomCount >= box.max_chocolates) return "full";
    return "partial";
  }, [box]);

  const handleUnlockWithCode = async () => {
    if (!lock) return;
    setUnlockState("submitting");
    setUnlockError(null);
    try {
      const input: LockInputTwoChannel = {
        type: "two_channel",
        cocoaCode: cocoaCodeInput.trim(),
      };
      const result = await claimUnlock(boxId, input);
      if (!result.ok) {
        if (result.reason === "wrong_code") {
          setUnlockError("That cocoa code doesn’t seem to match this box.");
        } else {
          setUnlockError("We couldn’t unlock this box just now.");
        }
        setUnlockState("idle");
        return;
      }

      setUnlockState("unlocked");
      setUnlockError(null);
      if (!box?.opened_at) {
        try {
          await markBoxOpened(boxId);
          setBox((prev) =>
            prev ? { ...prev, opened_at: new Date().toISOString() } : prev,
          );
        } catch {
          // Non-critical for the viewer
        }
      }
    } catch (e) {
      const message =
        e instanceof Error ? e.message : "Something went wrong unlocking this box.";
      setUnlockError(message);
      setUnlockState("idle");
    }
  };

  const startHoldUnlock = () => {
    if (!lock || lock.lock_type !== "hold") return;
    setUnlockError(null);
    setUnlockState("submitting");
    const timeout = window.setTimeout(async () => {
      try {
        const result = await claimUnlock(boxId, { type: "hold" });
        if (!result.ok) {
          setUnlockError("We couldn’t unlock this box just now.");
          setUnlockState("idle");
          return;
        }
        setUnlockState("unlocked");
        if (!box?.opened_at) {
          try {
            await markBoxOpened(boxId);
            setBox((prev) =>
              prev ? { ...prev, opened_at: new Date().toISOString() } : prev,
            );
          } catch {
            // Non-critical
          }
        }
      } catch (e) {
        const message =
          e instanceof Error
            ? e.message
            : "Something went wrong unlocking this box.";
        setUnlockError(message);
        setUnlockState("idle");
      }
    }, 1200);
    holdTimeoutRef.current = timeout;
  };

  const cancelHoldUnlock = () => {
    if (holdTimeoutRef.current !== null) {
      window.clearTimeout(holdTimeoutRef.current);
      holdTimeoutRef.current = null;
      if (unlockState === "submitting") {
        setUnlockState("idle");
      }
    }
  };

  const handleChocolateTap = async (chocolate: Chocolate) => {
    setSelectedChocolate(chocolate);
    setIsMessageModalOpen(true);

    if (chocolate.state === "wrapped") {
      try {
        await openChocolate(chocolate.id);
        setChocolates((prev) =>
          prev.map((c) =>
            c.id === chocolate.id
              ? {
                  ...c,
                  state: "opened",
                  opened_at: new Date().toISOString(),
                }
              : c,
          ),
        );
      } catch {
        // Keep experience gentle; message still shown.
      }
    }
  };

  const startBloom = (chocolate: Chocolate) => {
    if (chocolate.state === "bloomed") return;
    bloomTriggeredRef.current = false;
    setBloomingId(chocolate.id);

    const timeout = window.setTimeout(async () => {
      bloomTriggeredRef.current = true;
      try {
        await bloomChocolate(boxId, chocolate.id);
        setChocolates((prev) =>
          prev.map((c) =>
            c.id === chocolate.id
              ? {
                  ...c,
                  state: "bloomed",
                  bloomed_at: c.bloomed_at ?? new Date().toISOString(),
                }
              : c,
          ),
        );
        setBox((prev) =>
          prev
            ? {
                ...prev,
                bloom_count: (prev.bloom_count ?? 0) + 1,
              }
            : prev,
        );
      } catch {
        // Gentle failure; we simply do not update.
      } finally {
        setBloomingId(null);
      }
    }, 600);

    bloomTimeoutRef.current = timeout;
  };

  const cancelBloom = (chocolate: Chocolate) => {
    if (bloomTimeoutRef.current !== null) {
      window.clearTimeout(bloomTimeoutRef.current);
      bloomTimeoutRef.current = null;
    }
    if (!bloomTriggeredRef.current) {
      setBloomingId((current) =>
        current === chocolate.id ? null : current,
      );
    }
  };

  const shareCurrentLink = async () => {
    const href =
      typeof window !== "undefined"
        ? window.location.href
        : `${pathname ?? `/box/${boxId}`}`;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(href);
        return;
      }
      throw new Error("Clipboard API unavailable");
    } catch {
      try {
        const textarea = document.createElement("textarea");
        textarea.value = href;
        textarea.setAttribute("readonly", "true");
        textarea.style.position = "fixed";
        textarea.style.opacity = "0";
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand("copy");
        document.body.removeChild(textarea);
      } catch {
        // Silent; user can still see the URL.
      }
    }
  };

  const emptySlots = useMemo(() => {
    if (!box) return [];
    const taken = new Set(chocolates.map((c) => c.slot_index));
    const slots = [];
    for (let i = 1; i <= box.max_chocolates; i += 1) {
      if (!taken.has(i)) {
        slots.push(i);
      }
    }
    return slots;
  }, [box, chocolates]);

  useEffect(() => {
    if (emptySlots.length === 0) {
      setContributionSlot(null);
    } else if (contributionSlot === null || !emptySlots.includes(contributionSlot)) {
      setContributionSlot(emptySlots[0]);
    }
  }, [emptySlots, contributionSlot]);

  const handleAddChocolate = async () => {
    if (!box || contributionSlot === null) return;
    setContributionSaving(true);
    setContributionError(null);
    try {
      const updated = await addAnonymousChocolate(
        box.id,
        contributionSlot,
        contributionDesign,
        contributionMessage.trim(),
      );
      setChocolates(updated);
      setContributionMessage("");
      if (emptySlots.length > 1) {
        const nextSlot = emptySlots.find((slot) => slot !== contributionSlot);
        if (nextSlot) setContributionSlot(nextSlot);
      }
    } catch (e) {
      const message = e instanceof Error ? e.message : "Unable to add a chocolate.";
      if (message === "SLOT_ALREADY_TAKEN") {
        setContributionError("That slot is already taken. Please choose another.");
      } else if (message === "ANON_SENDER_LIMIT_REACHED") {
        setContributionError(
          "You’ve already added two chocolates to this box. Thank you.",
        );
      } else {
        setContributionError("We couldn’t add your chocolate just now.");
      }
    } finally {
      setContributionSaving(false);
    }
  };

  const renderFlowerIndicator = () => {
    if (!box) return null;
    const bloomCount = box.bloom_count ?? 0;

    let label = "Little bud";
    let detail = "Blooming will start as you open pieces.";
    if (flowerStatus === "partial") {
      label = "Partly in bloom";
      detail = "Some pieces have bloomed. The rest can follow in their time.";
    } else if (flowerStatus === "full") {
      label = "Fully in bloom";
      detail = "Every chocolate in this box has been gently opened.";
    }

    return (
      <Card className="flex flex-col gap-[var(--space-base-xs)] bg-[var(--color-semantic-surfaceAlt)]">
        <div className="flex items-center justify-between gap-[var(--space-base-sm)]">
          <div className="flex items-center gap-[var(--space-base-xs)]">
            <span className="h-3 w-3 rounded-full bg-[var(--color-semantic-flowerPetal)]" />
            <span className="font-heading text-xs text-[var(--color-semantic-text)]">
              {label}
            </span>
          </div>
          <span className="font-body text-[10px] text-[var(--color-semantic-textMuted)]">
            {bloomCount}/{box.max_chocolates} bloomed
          </span>
        </div>
        <p className="font-body text-[10px] text-[var(--color-semantic-textMuted)]">
          {detail}
        </p>
      </Card>
    );
  };

  const renderChocolateStateLabel = (chocolate: Chocolate) => {
    if (chocolate.state === "wrapped") {
      return "Tap to unwrap";
    }
    if (chocolate.state === "opened") {
      return "Hold to bloom";
    }
    return "Bloomed";
  };

  return (
    <main className="min-h-screen bg-[var(--color-semantic-bg)] px-[var(--space-base-lg)] py-[var(--space-base-xl)]">
      <div className="mx-auto flex max-w-4xl flex-col gap-[var(--space-base-lg)]">
        <header className="flex flex-col gap-[var(--space-base-xs)]">
          <Chip className="self-start bg-[var(--color-semantic-surfaceAlt)]">
            ChocoBox
          </Chip>
          <h1 className="font-heading text-2xl text-[var(--color-semantic-text)]">
            A small box of chocolates
          </h1>
          <p className="font-body text-sm text-[var(--color-semantic-textMuted)] max-w-2xl">
            Take your time. You can open pieces one by one, and bloom them when
            you&apos;re ready.
          </p>
        </header>

        {loading && (
          <Card>
            <p className="font-body text-sm text-[var(--color-semantic-textMuted)]">
              We&apos;re gently fetching your box…
            </p>
          </Card>
        )}

        {!loading && error && (
          <Card>
            <p className="font-body text-sm text-[var(--color-semantic-brandStrong)]">
              {error}
            </p>
          </Card>
        )}

        {!loading && !error && box && (
          <>
            {renderFlowerIndicator()}

            {isLocked && lock && (
              <Card className="flex flex-col gap-[var(--space-base-md)]">
                <div>
                  <h2 className="font-heading text-sm text-[var(--color-semantic-text)]">
                    Unlock this box
                  </h2>
                  <p className="font-body text-xs text-[var(--color-semantic-textMuted)]">
                    A small ritual before the lid lifts.
                  </p>
                </div>

                {lock.lock_type === "two_channel" && (
                  <div className="flex flex-col gap-[var(--space-base-sm)]">
                    <label className="font-body text-xs text-[var(--color-semantic-text)]">
                      Cocoa code
                    </label>
                    <Input
                      value={cocoaCodeInput}
                      onChange={(e) => setCocoaCodeInput(e.target.value)}
                      maxLength={8}
                      placeholder="Four gentle digits"
                    />
                    {unlockError && (
                      <p className="font-body text-xs text-[var(--color-semantic-brandStrong)]">
                        {unlockError}
                      </p>
                    )}
                    <div className="flex justify-end">
                      <Button
                        variant="primary"
                        onClick={handleUnlockWithCode}
                        disabled={unlockState === "submitting"}
                      >
                        {unlockState === "submitting"
                          ? "Checking…"
                          : "Unlock box"}
                      </Button>
                    </div>
                  </div>
                )}

                {lock.lock_type === "hold" && (
                  <div className="flex flex-col gap-[var(--space-base-sm)]">
                    <p className="font-body text-xs text-[var(--color-semantic-textMuted)]">
                      When you&apos;re ready, press and hold the button below
                      for a moment.
                    </p>
                    {unlockError && (
                      <p className="font-body text-xs text-[var(--color-semantic-brandStrong)]">
                        {unlockError}
                      </p>
                    )}
                    <Button
                      variant="primary"
                      onMouseDown={startHoldUnlock}
                      onMouseUp={cancelHoldUnlock}
                      onMouseLeave={cancelHoldUnlock}
                      onTouchStart={startHoldUnlock}
                      onTouchEnd={cancelHoldUnlock}
                      onTouchCancel={cancelHoldUnlock}
                    >
                      {unlockState === "submitting"
                        ? "Holding…"
                        : "Press and hold to unwrap"}
                    </Button>
                  </div>
                )}
              </Card>
            )}

            {!isLocked && (
              <Card className="flex flex-col gap-[var(--space-base-md)]">
                <div className="flex items-center justify-between gap-[var(--space-base-sm)]">
                  <div className="flex flex-col gap-[var(--space-base-xs)]">
                    <span className="font-heading text-sm text-[var(--color-semantic-text)]">
                      {box.mode === "receive" && !isOwnerView
                        ? "Leave a chocolate"
                        : "Inside this box"}
                    </span>
                    <span className="font-body text-xs text-[var(--color-semantic-textMuted)]">
                      {box.mode === "receive" && !isOwnerView
                        ? "Choose an empty slot and tuck a message inside."
                        : "Tap a chocolate to read what&apos;s tucked inside. Hold to let it bloom."}
                    </span>
                  </div>
                  {box.mode === "receive" && isOwnerView && (
                    <Chip className="bg-[var(--color-semantic-surfaceAlt)]">
                      Owner view
                    </Chip>
                  )}
                </div>

                {box.mode === "receive" && !isOwnerView && (
                  <div className="flex flex-col gap-[var(--space-base-sm)] rounded-[var(--radius-base-md)] bg-[var(--color-semantic-surfaceAlt)] p-[var(--space-base-sm)]">
                    <div className="flex flex-col gap-[var(--space-base-xs)]">
                      <label className="font-body text-xs text-[var(--color-semantic-text)]">
                        Choose an empty slot
                      </label>
                      <div className="flex flex-wrap gap-[var(--space-base-xs)]">
                        {emptySlots.length === 0 && (
                          <span className="font-body text-xs text-[var(--color-semantic-textMuted)]">
                            All slots are filled.
                          </span>
                        )}
                        {emptySlots.map((slot) => (
                          <button
                            key={slot}
                            type="button"
                            onClick={() => setContributionSlot(slot)}
                            className={`rounded-[var(--radius-base-pill)] border-[var(--border-base-thin)] border-[color:var(--color-semantic-outline)] px-[var(--space-base-sm)] py-[var(--space-base-xs)] text-xs font-body ${
                              contributionSlot === slot
                                ? "bg-[var(--color-semantic-surface)] shadow-[var(--shadow-semantic-focus)]"
                                : "bg-[var(--color-semantic-surfaceAlt)]"
                            }`}
                          >
                            {`Slot ${slot}`}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="flex items-center gap-[var(--space-base-sm)]">
                      <label className="font-body text-xs text-[var(--color-semantic-text)]">
                        Design
                      </label>
                      <div className="flex gap-[var(--space-base-xs)]">
                        {[1, 2, 3].map((option) => (
                          <button
                            key={option}
                            type="button"
                            onClick={() => setContributionDesign(option)}
                            className={`rounded-[var(--radius-base-pill)] border-[var(--border-base-thin)] border-[color:var(--color-semantic-outline)] px-[var(--space-base-sm)] py-[var(--space-base-xs)] text-xs font-body ${
                              contributionDesign === option
                                ? "bg-[var(--color-semantic-surface)] shadow-[var(--shadow-semantic-focus)]"
                                : "bg-[var(--color-semantic-surfaceAlt)]"
                            }`}
                          >
                            {`Design ${option}`}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="flex flex-col gap-[var(--space-base-xs)]">
                      <label className="font-body text-xs text-[var(--color-semantic-text)]">
                        Message
                      </label>
                      <textarea
                        value={contributionMessage}
                        maxLength={300}
                        onChange={(e) => setContributionMessage(e.target.value)}
                        className="min-h-[80px] w-full resize-none rounded-[var(--radius-base-md)] border-[var(--border-base-thin)] border-[color:var(--color-semantic-outline)] bg-[var(--color-semantic-surface)] px-[var(--space-base-sm)] py-[var(--space-base-xs)] font-body text-xs text-[var(--color-semantic-text)] placeholder:text-[var(--color-semantic-textMuted)] outline-none focus:shadow-[var(--shadow-semantic-focus)] focus:border-[color:var(--color-semantic-brand)]"
                        placeholder="A short, gentle note."
                      />
                    </div>

                    {contributionError && (
                      <p className="font-body text-xs text-[var(--color-semantic-brandStrong)]">
                        {contributionError}
                      </p>
                    )}

                    <div className="flex justify-end">
                      <Button
                        variant="primary"
                        onClick={handleAddChocolate}
                        disabled={
                          contributionSaving ||
                          emptySlots.length === 0 ||
                          contributionSlot === null ||
                          contributionMessage.trim().length === 0
                        }
                      >
                        {contributionSaving ? "Adding..." : "Add chocolate"}
                      </Button>
                    </div>
                  </div>
                )}

                <div className="grid gap-[var(--space-base-sm)] sm:grid-cols-3 md:grid-cols-4">
                  {chocolates.map((chocolate) => (
                    <div
                      key={chocolate.id}
                      className="relative flex flex-col gap-[var(--space-base-xs)] rounded-[var(--radius-base-md)] border-[var(--border-base-thin)] border-[color:var(--color-semantic-outline)] bg-[var(--color-semantic-surfaceAlt)] p-[var(--space-base-sm)]"
                    >
                      <button
                        type="button"
                        className="flex flex-1 flex-col items-start gap-[var(--space-base-xs)] text-left"
                        onClick={() => handleChocolateTap(chocolate)}
                        onMouseDown={() => startBloom(chocolate)}
                        onMouseUp={() => cancelBloom(chocolate)}
                        onMouseLeave={() => cancelBloom(chocolate)}
                        onTouchStart={() => startBloom(chocolate)}
                        onTouchEnd={() => cancelBloom(chocolate)}
                        onTouchCancel={() => cancelBloom(chocolate)}
                      >
                        <span className="font-heading text-sm text-[var(--color-semantic-text)]">
                          {`Piece ${chocolate.slot_index}`}
                        </span>
                        <span className="font-body text-[10px] text-[var(--color-semantic-textMuted)]">
                          {renderChocolateStateLabel(chocolate)}
                        </span>
                        {chocolate.state === "bloomed" && (
                          <span className="mt-[var(--space-base-xs)] inline-flex items-center gap-1 rounded-[var(--radius-base-pill)] bg-[var(--color-semantic-flowerPetal)] px-[var(--space-base-xs)] py-[2px] text-[10px] font-body text-[var(--color-semantic-text)]">
                            <span className="h-2 w-2 rounded-full bg-[var(--color-semantic-brandStrong)]" />
                            Bloomed
                          </span>
                        )}
                      </button>
                      {bloomingId === chocolate.id && (
                        <div className="pointer-events-none absolute inset-0 rounded-[var(--radius-base-md)] border-[var(--border-base-thick)] border-[color:var(--color-semantic-flowerPetal)]" />
                      )}
                    </div>
                  ))}
                </div>

                {chocolates.length === 0 && (
                  <p className="font-body text-xs text-[var(--color-semantic-textMuted)]">
                    This box doesn&apos;t have any chocolates yet.
                  </p>
                )}
              </Card>
            )}
          </>
        )}

        <section className="flex flex-col gap-[var(--space-base-sm)] rounded-[var(--radius-base-lg)] bg-[var(--color-semantic-surface)] p-[var(--space-base-sm)] md:flex-row md:items-center md:justify-between">
          <div className="flex flex-col gap-[var(--space-base-xs)]">
            <span className="font-heading text-xs text-[var(--color-semantic-text)]">
              Share or create your own
            </span>
            <span className="font-body text-[10px] text-[var(--color-semantic-textMuted)]">
              You can share this box as it is, or head back and create one of
              your own.
            </span>
          </div>
          <div className="flex gap-[var(--space-base-sm)]">
            <Button variant="secondary" onClick={shareCurrentLink}>
              Share link
            </Button>
            <Button variant="ghost" onClick={() => router.push("/")}>
              Create yours
            </Button>
          </div>
        </section>

        <Modal
          open={isMessageModalOpen && !!selectedChocolate}
          onClose={() => setIsMessageModalOpen(false)}
          title={
            selectedChocolate
              ? `Piece ${selectedChocolate.slot_index}`
              : undefined
          }
        >
          <p className="font-body text-sm text-[var(--color-semantic-text)] whitespace-pre-wrap">
            {selectedChocolate?.message || "This piece doesn’t hold a note yet."}
          </p>
        </Modal>
      </div>
    </main>
  );
}

