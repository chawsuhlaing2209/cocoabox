'use client';

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Chip } from "@/components/ui/Chip";

export default function LandingPage() {
  const router = useRouter();

  return (
    <main className="min-h-screen bg-[var(--color-semantic-bg)] px-[var(--space-base-lg)] py-[var(--space-base-xl)]">
      <div className="mx-auto flex max-w-4xl flex-col gap-[var(--space-base-xl)]">
        <header className="flex flex-col gap-[var(--space-base-sm)]">
          <Chip className="self-start bg-[var(--color-semantic-surfaceAlt)]">
            A little box of words
          </Chip>
          <h1 className="font-heading text-4xl text-[var(--color-semantic-text)]">
            ChocoBox
          </h1>
          <p className="font-body text-sm text-[var(--color-semantic-textMuted)] max-w-xl">
            A warm cream box where you can tuck tiny notes inside chocolate
            shapes and share them with someone gentle.
          </p>
        </header>

        <section className="grid gap-[var(--space-base-lg)] md:grid-cols-3">
          <Card className="flex flex-col gap-[var(--space-base-md)]">
            <h2 className="font-heading text-lg text-[var(--color-semantic-text)]">
              Send a ChocoBox
            </h2>
            <p className="font-body text-sm text-[var(--color-semantic-textMuted)]">
              Choose a box, wrap it, tuck messages into chocolates, and share a
              link.
            </p>
            <Button
              onClick={() => router.push("/send")}
              className="mt-auto"
              variant="primary"
            >
              Send a ChocoBox
            </Button>
          </Card>

          <Card className="flex flex-col gap-[var(--space-base-md)]">
            <h2 className="font-heading text-lg text-[var(--color-semantic-text)]">
              Receive a ChocoBox
            </h2>
            <p className="font-body text-sm text-[var(--color-semantic-textMuted)]">
              Set up an empty box and invite others to quietly tuck chocolates
              inside.
            </p>
            <Button
              onClick={() => router.push("/receive")}
              className="mt-auto"
              variant="secondary"
            >
              Receive a ChocoBox
            </Button>
          </Card>

          <Card className="flex flex-col gap-[var(--space-base-md)]">
            <h2 className="font-heading text-lg text-[var(--color-semantic-text)]">
              Open a ChocoBox
            </h2>
            <p className="font-body text-sm text-[var(--color-semantic-textMuted)]">
              Already have a link or code? Open the box and read what&apos;s
              inside.
            </p>
            <Button
              onClick={() => router.push("/open")}
              className="mt-auto"
              variant="ghost"
            >
              Open a ChocoBox
            </Button>
          </Card>
        </section>

        <footer className="mt-[var(--space-base-lg)] flex items-center justify-between text-xs font-body text-[var(--color-semantic-fog)]">
          <span>Made for gentle, quiet moments.</span>
          <Link
            href="/send"
            className="underline decoration-[var(--color-semantic-accent)] underline-offset-2"
          >
            Create your first box
          </Link>
        </footer>
      </div>
    </main>
  );
}

