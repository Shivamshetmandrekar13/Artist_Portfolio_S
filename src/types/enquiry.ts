export const ENQUIRY_TYPES = ["artwork", "commission", "collaboration", "other"] as const;
export type EnquiryType = (typeof ENQUIRY_TYPES)[number];

export const ENQUIRY_STATUSES = ["new", "in_progress", "closed"] as const;
export type EnquiryStatus = (typeof ENQUIRY_STATUSES)[number];

export const ENQUIRY_TYPE_LABELS: Record<EnquiryType, string> = {
  artwork: "Buy an artwork",
  commission: "Commission",
  collaboration: "Collaboration",
  other: "Something else",
};

export const ENQUIRY_STATUS_LABELS: Record<EnquiryStatus, string> = {
  new: "New",
  in_progress: "In progress",
  closed: "Closed",
};

/** Quick picks in the form; the visitor can skip them. */
export const BUDGET_OPTIONS = ["Under ₹25k", "₹25k – ₹75k", "₹75k – ₹2L", "₹2L+", "Not sure yet"] as const;
export const TIMELINE_OPTIONS = ["Within a month", "1 – 3 months", "3+ months", "Flexible"] as const;

export interface Enquiry {
  id: string;
  created_at: string;
  type: EnquiryType;
  status: EnquiryStatus;
  name: string;
  email: string;
  phone: string | null;
  message: string;
  budget: string | null;
  timeline: string | null;
  painting_id: string | null;
  painting_title: string | null;
  notes: string;
  email_sent: boolean;
}

/** The artwork an enquiry is about, as passed to the form. */
export interface EnquiryArtwork {
  id: string;
  title: string;
  image_url: string;
}
