"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";

export function CopyCode({ code, variant = "outline" }: { code: string; variant?: "outline" | "inverse" }) {
  const [copied, setCopied] = useState(false);
  return (
    <Button
      type="button"
      size="sm"
      variant={variant}
      onClick={() => {
        navigator.clipboard?.writeText(code).then(() => {
          setCopied(true);
          setTimeout(() => setCopied(false), 2000);
        });
      }}
    >
      {copied ? "Copié ✓" : "Copier"}
    </Button>
  );
}
