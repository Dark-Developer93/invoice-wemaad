import type { ReactNode } from "react";

import { BidiIsolate } from "./components/BidiIsolate";

/**
 * Split an ICU-style `{name}` template into text + isolated value nodes so
 * Latin fragments stay correctly ordered inside RTL sentences.
 */
export function formatEmailMessageWithBidi(
  template: string,
  values: Record<string, string | number>,
): ReactNode[] {
  const parts = template.split(/\{(\w+)\}/g);
  const nodes: ReactNode[] = [];
  for (let i = 0; i < parts.length; i++) {
    const part = parts[i];
    if (i % 2 === 1) {
      const value = part in values ? String(values[part]) : `{${part}}`;
      nodes.push(
        <BidiIsolate key={`v-${i}-${part}`}>{value}</BidiIsolate>,
      );
    } else if (part) {
      nodes.push(<span key={`t-${i}`}>{part}</span>);
    }
  }
  return nodes;
}
