"use client";

import { useState } from "react";
import EnquiryDialog from "./EnquiryDialog";
import type { EnquiryArtwork, EnquiryType } from "@/types/enquiry";

interface EnquiryButtonProps extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, "type"> {
  /** Preselected enquiry type when no artwork is given. */
  enquiry?: EnquiryType;
  artwork?: EnquiryArtwork | null;
}

/** A button that opens the enquiry form. Use it anywhere, including in Server Components. */
export default function EnquiryButton({ enquiry = "commission", artwork, onClick, children, ...rest }: EnquiryButtonProps) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        onClick={(e) => {
          onClick?.(e);
          setOpen(true);
        }}
        {...rest}
      >
        {children}
      </button>
      {/* Mounted only while open, so every visit starts with a fresh form. */}
      {open && <EnquiryDialog open onClose={() => setOpen(false)} defaultType={enquiry} artwork={artwork} />}
    </>
  );
}
