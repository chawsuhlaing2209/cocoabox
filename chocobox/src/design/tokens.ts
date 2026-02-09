import rawTokens from "./tokens.json";

type Primitive = string | number;

type RawTokenLeaf = {
  $value: Primitive;
  $type: string;
};

type RawTokenTree = {
  [key: string]: RawTokenLeaf | RawTokenTree;
};

type FlattenedToken = {
  value: Primitive;
  type: string;
};

export type FlattenedTokens = Record<string, FlattenedToken>;

const rawTokenTree = rawTokens as RawTokenTree;

function isLeaf(node: RawTokenLeaf | RawTokenTree): node is RawTokenLeaf {
  return typeof (node as RawTokenLeaf).$value !== "undefined";
}

function flattenTokens(
  tree: RawTokenTree,
  path: string[] = [],
  acc: FlattenedTokens = {},
): FlattenedTokens {
  for (const [key, value] of Object.entries(tree)) {
    const nextPath = [...path, key];
    if (isLeaf(value)) {
      acc[nextPath.join(".")] = {
        value: value.$value,
        type: value.$type,
      };
    } else {
      flattenTokens(value, nextPath, acc);
    }
  }
  return acc;
}

const flattened = flattenTokens(rawTokenTree);

function resolveTokenValue(path: string, seen: Set<string> = new Set()): Primitive {
  const entry = flattened[path];
  if (!entry) {
    throw new Error(`Unknown design token: ${path}`);
  }

  const current = entry.value;
  if (typeof current !== "string") {
    return current;
  }

  // Simple reference, e.g. "{color.base.cream}"
  const simpleRef = current.match(/^\{(.+)\}$/);
  if (simpleRef) {
    const refPath = simpleRef[1];
    if (seen.has(refPath)) {
      throw new Error(`Circular token reference involving ${refPath}`);
    }
    seen.add(refPath);
    const resolved = resolveTokenValue(refPath, seen);
    entry.value = resolved;
    return resolved;
  }

  // Inline references, e.g. "0 4px 0 {color.base.shadowInk}"
  let resolvedString = current;
  const refRegex = /\{([^}]+)\}/g;
  let match: RegExpExecArray | null;

  while ((match = refRegex.exec(current))) {
    const refPath = match[1];
    const resolved = resolveTokenValue(refPath, seen);
    resolvedString = resolvedString.replace(match[0], String(resolved));
  }

  entry.value = resolvedString;
  return resolvedString;
}

// Resolve all references eagerly so components can rely on plain values.
for (const path of Object.keys(flattened)) {
  resolveTokenValue(path);
}

/**
 * Resolved design tokens keyed by their dot-path, e.g. "color.semantic.bg".
 */
export const tokens: FlattenedTokens = flattened;

/**
 * Helper to get the CSS variable reference for a token path.
 *
 * Example: tokenVar("color.semantic.bg") -> "var(--color-semantic-bg)"
 */
export function tokenVar(path: string): string {
  const cssVarName = `--${path.replace(/\./g, "-")}`;
  return `var(${cssVarName})`;
}

