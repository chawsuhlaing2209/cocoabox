import { getSupabaseClient } from "./supabaseClient";
import { getOrCreateAnonId } from "./anon";

export type BoxMode = "send" | "receive";
export type LockType = "two_channel" | "hold";

export type ChocolateState = "wrapped" | "opened" | "bloomed";

export interface Box {
  id: string;
  owner_id: string | null;
  mode: BoxMode;
  box_design: number;
  wrap_design: number;
  max_chocolates: number;
  opened_at: string | null;
  bloom_count: number | null;
  sender_key_hash: string | null;
  created_at: string;
  updated_at: string;
}

export interface AccessLock {
  box_id: string;
  lock_type: LockType;
  secret_hash: string | null;
  cocoa_code_hash: string | null;
  claimed_by: string | null;
  claimed_at: string | null;
}

export interface Chocolate {
  id: string;
  box_id: string;
  slot_index: number;
  design_id: number;
  message: string;
  state: ChocolateState;
  created_by: string | null;
  opened_at: string | null;
  bloomed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface CreateSendBoxPayload {
  boxDesign: number; // 1-3
  wrapDesign: number; // 1-3
  chocolates: Array<{
    slotIndex: number;
    designId: number;
    message: string;
  }>;
  lock: {
    type: LockType;
    cocoaCode?: string;
  };
}

export interface CreateSendBoxResult {
  boxId: string;
  receiverLink: string;
  senderLink: string;
  cocoaCode?: string;
}

export interface CreateReceiveBoxPayload {
  boxDesign: number; // 1-3
  wrapDesign: number; // 1-3
  slots: number; // 1-9
}

export interface CreateReceiveBoxResult {
  boxId: string;
  receiveLink: string;
  ownerLink: string;
}

export interface LockInputTwoChannel {
  type: "two_channel";
  cocoaCode: string;
}

export interface LockInputHold {
  type: "hold";
}

export type LockInput = LockInputTwoChannel | LockInputHold;

export interface ClaimUnlockResult {
  ok: boolean;
  reason?: "not_found" | "wrong_code" | "unknown_lock";
}

function isLikelyUuid(value: string): boolean {
  return /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/.test(
    value,
  );
}

async function hashString(value: string): Promise<string> {
  if (typeof crypto !== "undefined" && "subtle" in crypto) {
    const encoder = new TextEncoder();
    const data = encoder.encode(value);
    const hashBuffer = await crypto.subtle.digest("SHA-256", data);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map((b) => b.toString(16).padStart(2, "0")).join("");
  }

  // Non-cryptographic fallback for environments without Web Crypto.
  let hash = 0;
  for (let i = 0; i < value.length; i += 1) {
    const chr = value.charCodeAt(i);
    hash = (hash << 5) - hash + chr;
    hash |= 0; // Convert to 32bit integer
  }
  return String(hash);
}

function buildBoxLinks(boxId: string) {
  const basePath = `/box/${boxId}`;
  return {
    receiverLink: basePath,
    senderLink: `${basePath}?sender=1`,
    ownerLink: `${basePath}?owner=1`,
  };
}

export async function createSendBox(
  payload: CreateSendBoxPayload,
): Promise<CreateSendBoxResult> {
  const supabase = getSupabaseClient();

  const { data: boxData, error: boxError } = await supabase
    .from("boxes")
    .insert({
      mode: "send",
      box_design: payload.boxDesign,
      wrap_design: payload.wrapDesign,
      max_chocolates: payload.chocolates.length,
    })
    .select("id")
    .single();

  if (boxError || !boxData) {
    throw new Error(boxError?.message ?? "Failed to create box");
  }

  const boxId = boxData.id as string;

  let cocoaCode: string | undefined;
  let cocoaCodeHash: string | null = null;

  if (payload.lock.type === "two_channel") {
    cocoaCode =
      payload.lock.cocoaCode ??
      String(Math.floor(1000 + Math.random() * 9000));
    cocoaCodeHash = await hashString(cocoaCode);
  }

  const { error: lockError } = await supabase.from("access_locks").insert({
    box_id: boxId,
    lock_type: payload.lock.type,
    cocoa_code_hash: cocoaCodeHash,
    secret_hash: null,
  });

  if (lockError) {
    throw new Error(lockError.message);
  }

  if (payload.chocolates.length > 0) {
    const chocolatesToInsert = payload.chocolates.map((chocolate) => ({
      box_id: boxId,
      // Database expects 1-based slot indices; UI uses 0-based.
      slot_index: chocolate.slotIndex + 1,
      design_id: chocolate.designId,
      message: chocolate.message,
      state: "wrapped",
      created_by: null,
    }));

    const { error: chocolatesError } = await supabase
      .from("chocolates")
      .insert(chocolatesToInsert);

    if (chocolatesError) {
      throw new Error(chocolatesError.message);
    }
  }

  const links = buildBoxLinks(boxId);

  return {
    boxId,
    receiverLink: links.receiverLink,
    senderLink: links.senderLink,
    cocoaCode,
  };
}

export async function createReceiveBox(
  payload: CreateReceiveBoxPayload,
): Promise<CreateReceiveBoxResult> {
  const supabase = getSupabaseClient();

  const { data: boxData, error: boxError } = await supabase
    .from("boxes")
    .insert({
      mode: "receive",
      box_design: payload.boxDesign,
      wrap_design: payload.wrapDesign,
      max_chocolates: payload.slots,
    })
    .select("id")
    .single();

  if (boxError || !boxData) {
    throw new Error(boxError?.message ?? "Failed to create receive box");
  }

  const boxId = boxData.id as string;

  const { error: lockError } = await supabase.from("access_locks").insert({
    box_id: boxId,
    lock_type: "hold",
    cocoa_code_hash: null,
    secret_hash: null,
  });

  if (lockError) {
    throw new Error(lockError.message);
  }

  const links = buildBoxLinks(boxId);

  return {
    boxId,
    receiveLink: links.receiverLink,
    ownerLink: links.ownerLink,
  };
}

export async function addAnonymousChocolate(
  boxId: string,
  slotIndex: number,
  designId: number,
  message: string,
): Promise<Chocolate[]> {
  const supabase = getSupabaseClient();
  const anonId = getOrCreateAnonId();

  if (!anonId) {
    throw new Error("ANON_ID_UNAVAILABLE");
  }

  // Enforce max 2 contributions per anon sender per box.
  const { data: senderRow, error: senderError } = await supabase
    .from("anonymous_senders")
    .select("box_id, anon_id, contribution_count")
    .eq("box_id", boxId)
    .eq("anon_id", anonId)
    .maybeSingle();

  if (senderError && senderError.code !== "PGRST116") {
    // PGRST116 = no rows found for maybeSingle
    throw new Error(senderError.message);
  }

  const currentCount = senderRow?.contribution_count ?? 0;
  if (currentCount >= 2) {
    throw new Error("ANON_SENDER_LIMIT_REACHED");
  }

  // Ensure slot is not already taken.
  const { data: existingChocolate, error: existingError } = await supabase
    .from("chocolates")
    .select("id")
    .eq("box_id", boxId)
    .eq("slot_index", slotIndex);

  if (existingError) {
    throw new Error(existingError.message);
  }

  if (existingChocolate && existingChocolate.length > 0) {
    throw new Error("SLOT_ALREADY_TAKEN");
  }

  const { error: insertError } = await supabase.from("chocolates").insert({
    box_id: boxId,
    slot_index: slotIndex,
    design_id: designId,
    message,
    state: "wrapped",
    created_by: anonId,
  });

  if (insertError) {
    throw new Error(insertError.message);
  }

  if (senderRow) {
    const { error: updateSenderError } = await supabase
      .from("anonymous_senders")
      .update({
        contribution_count: currentCount + 1,
      })
      .eq("box_id", boxId)
      .eq("anon_id", anonId);

    if (updateSenderError) {
      throw new Error(updateSenderError.message);
    }
  } else {
    const { error: insertSenderError } = await supabase
      .from("anonymous_senders")
      .insert({
        box_id: boxId,
        anon_id: anonId,
        contribution_count: 1,
      });

    if (insertSenderError) {
      throw new Error(insertSenderError.message);
    }
  }

  const { data: chocolates, error: chocolatesError } = await supabase
    .from("chocolates")
    .select("*")
    .eq("box_id", boxId)
    .order("slot_index", { ascending: true });

  if (chocolatesError || !chocolates) {
    throw new Error(chocolatesError?.message ?? "Failed to fetch chocolates");
  }

  return chocolates as Chocolate[];
}

export async function getBox(
  boxId: string,
): Promise<{
  box: Box | null;
  lock: AccessLock | null;
  chocolates: Chocolate[];
}> {
  if (!boxId || !isLikelyUuid(boxId)) {
    return { box: null, lock: null, chocolates: [] };
  }

  const supabase = getSupabaseClient();

  const { data: box, error: boxError } = await supabase
    .from("boxes")
    .select("*")
    .eq("id", boxId)
    .maybeSingle();

  if (boxError) {
    throw new Error(boxError.message);
  }

  if (!box) {
    return { box: null, lock: null, chocolates: [] };
  }

  const { data: lock, error: lockError } = await supabase
    .from("access_locks")
    .select("*")
    .eq("box_id", boxId)
    .maybeSingle();

  if (lockError) {
    throw new Error(lockError.message);
  }

  const { data: chocolates, error: chocolatesError } = await supabase
    .from("chocolates")
    .select("*")
    .eq("box_id", boxId)
    .order("slot_index", { ascending: true });

  if (chocolatesError || !chocolates) {
    throw new Error(chocolatesError?.message ?? "Failed to fetch chocolates");
  }

  return {
    box: box as Box,
    lock: (lock as AccessLock | null) ?? null,
    chocolates: chocolates as Chocolate[],
  };
}

export async function claimUnlock(
  boxId: string,
  lockInput: LockInput,
): Promise<ClaimUnlockResult> {
  const supabase = getSupabaseClient();

  const { data: lock, error: lockError } = await supabase
    .from("access_locks")
    .select("*")
    .eq("box_id", boxId)
    .maybeSingle();

  if (lockError) {
    throw new Error(lockError.message);
  }

  if (!lock) {
    return { ok: false, reason: "not_found" };
  }

  if (lock.claimed_at) {
    return { ok: true };
  }

  if (lock.lock_type === "two_channel") {
    if (lockInput.type !== "two_channel" || !lockInput.cocoaCode) {
      return { ok: false, reason: "wrong_code" };
    }

    const inputHash = await hashString(lockInput.cocoaCode);
    if (inputHash !== lock.cocoa_code_hash) {
      return { ok: false, reason: "wrong_code" };
    }
  } else if (lock.lock_type === "hold") {
    // No additional input needed for hold lock.
  } else {
    return { ok: false, reason: "unknown_lock" };
  }

  const anonId = getOrCreateAnonId();

  const { error: updateError } = await supabase
    .from("access_locks")
    .update({
      claimed_at: new Date().toISOString(),
      claimed_by: anonId,
    })
    .eq("box_id", boxId);

  if (updateError) {
    throw new Error(updateError.message);
  }

  return { ok: true };
}

export async function markBoxOpened(boxId: string): Promise<void> {
  const supabase = getSupabaseClient();

  const { error } = await supabase
    .from("boxes")
    .update({
      opened_at: new Date().toISOString(),
    })
    .eq("id", boxId)
    .is("opened_at", null);

  if (error) {
    throw new Error(error.message);
  }
}

export async function bloomChocolate(
  boxId: string,
  chocolateId: string,
): Promise<void> {
  const supabase = getSupabaseClient();

  const { data: chocolate, error: fetchError } = await supabase
    .from("chocolates")
    .select("*")
    .eq("id", chocolateId)
    .eq("box_id", boxId)
    .maybeSingle();

  if (fetchError) {
    throw new Error(fetchError.message);
  }

  if (!chocolate) {
    return;
  }

  if (chocolate.state === "bloomed") {
    return;
  }

  const now = new Date().toISOString();

  const { error: updateChocolateError } = await supabase
    .from("chocolates")
    .update({
      state: "bloomed",
      bloomed_at: chocolate.bloomed_at ?? now,
    })
    .eq("id", chocolateId);

  if (updateChocolateError) {
    throw new Error(updateChocolateError.message);
  }

  const { data: box, error: boxError } = await supabase
    .from("boxes")
    .select("bloom_count")
    .eq("id", boxId)
    .maybeSingle();

  if (boxError) {
    throw new Error(boxError.message);
  }

  const currentBloomCount = box?.bloom_count ?? 0;

  const { error: updateBoxError } = await supabase
    .from("boxes")
    .update({
      bloom_count: currentBloomCount + 1,
    })
    .eq("id", boxId);

  if (updateBoxError) {
    throw new Error(updateBoxError.message);
  }
}

export async function openChocolate(chocolateId: string): Promise<void> {
  const supabase = getSupabaseClient();

  const { data: chocolate, error: fetchError } = await supabase
    .from("chocolates")
    .select("id, state, opened_at")
    .eq("id", chocolateId)
    .maybeSingle();

  if (fetchError) {
    throw new Error(fetchError.message);
  }

  if (!chocolate) {
    return;
  }

  if (chocolate.state !== "wrapped") {
    return;
  }

  const now = new Date().toISOString();

  const { error: updateError } = await supabase
    .from("chocolates")
    .update({
      state: "opened",
      opened_at: chocolate.opened_at ?? now,
    })
    .eq("id", chocolateId);

  if (updateError) {
    throw new Error(updateError.message);
  }
}

