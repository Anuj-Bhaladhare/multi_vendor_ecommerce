export type ReviewStatus = "Published" | "Hidden" | "Pending";
export type AttachmentKind = "image" | "pdf" | "audio";

export interface Review {
  id: string;
  number: number;
  productId: string;
  productName: string;
  storeId: string;
  seller: string;
  customerName: string;
  rating: number;
  title: string;
  body: string;
  variant: string;
  date: string;
  status: ReviewStatus;
  verified: boolean;
  helpful: number;
  attachments: { kind: AttachmentKind; name: string }[];
  reply?: string;
  /** Set when the seller reports the review for admin moderation. */
  reportedAt?: string;
  reportReason?: string;
  orderRef: string;
}
