import { useState } from "react";
import { Share2, Copy, Check, Mail, MessageCircle, Send, Linkedin, Facebook, Twitter } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel,
  DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const TITLE = "HeartCare — AI Heart Disease Prediction";
const TEXT = "Check your cardiovascular risk in seconds with HeartCare's AI risk assessment.";

function currentUrl() {
  return typeof window !== "undefined" ? window.location.href : "";
}

export function ShareButton() {
  const [copied, setCopied] = useState(false);

  const open = (url: string) => window.open(url, "_blank", "noopener,noreferrer");

  const nativeShare = async () => {
    const url = currentUrl();
    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({ title: TITLE, text: TEXT, url });
      } catch {
        /* user cancelled */
      }
    }
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(currentUrl());
      setCopied(true);
      toast.success("Link copied to clipboard");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Could not copy the link");
    }
  };

  const u = () => encodeURIComponent(currentUrl());
  const t = () => encodeURIComponent(`${TITLE} — ${TEXT}`);

  const targets = [
    { label: "WhatsApp", icon: MessageCircle, href: () => `https://wa.me/?text=${t()}%20${u()}` },
    { label: "Telegram", icon: Send, href: () => `https://t.me/share/url?url=${u()}&text=${t()}` },
    { label: "X / Twitter", icon: Twitter, href: () => `https://twitter.com/intent/tweet?url=${u()}&text=${t()}` },
    { label: "LinkedIn", icon: Linkedin, href: () => `https://www.linkedin.com/sharing/share-offsite/?url=${u()}` },
    { label: "Facebook", icon: Facebook, href: () => `https://www.facebook.com/sharer/sharer.php?u=${u()}` },
    { label: "Email", icon: Mail, href: () => `mailto:?subject=${encodeURIComponent(TITLE)}&body=${t()}%20${u()}` },
  ];

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" aria-label="Share this project" className="h-9 w-9">
          <Share2 className="h-4 w-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuLabel>Share HeartCare</DropdownMenuLabel>
        <DropdownMenuSeparator />
        {typeof navigator !== "undefined" && "share" in navigator && (
          <DropdownMenuItem onClick={nativeShare} className="gap-2">
            <Share2 className="h-4 w-4" /> More apps…
          </DropdownMenuItem>
        )}
        {targets.map((s) => (
          <DropdownMenuItem key={s.label} onClick={() => open(s.href())} className="gap-2">
            <s.icon className="h-4 w-4" /> {s.label}
          </DropdownMenuItem>
        ))}
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={copy} className="gap-2">
          {copied ? <Check className="h-4 w-4 text-primary" /> : <Copy className="h-4 w-4" />} Copy link
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
