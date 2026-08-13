/**
 * Shared clinical team directory used by the public doctors page, the
 * consultation booking flow and the doctor dashboard.
 *
 * `phone` powers tap-to-call (tel: links) and `upiId` powers the
 * GPay / UPI consultation payment link.
 */
export interface ClinicDoctor {
  slug: string;
  name: string;
  role: string;
  exp: string;
  tags: string[];
  city: string;
  rating: number;
  phone: string;
  upiId: string;
  feeInr: number;
}

export const CLINIC_TEAM: ClinicDoctor[] = [
  { slug: "priya-sharma", name: "Dr. Priya Sharma", role: "Chief Cardiologist", exp: "22 yrs", tags: ["Interventional", "Preventive Cardiology"], city: "Mumbai", rating: 4.9, phone: "+919000000101", upiId: "heartcare.priya@okicici", feeInr: 900 },
  { slug: "michael-chen", name: "Dr. Michael Chen", role: "Electrophysiologist", exp: "17 yrs", tags: ["Arrhythmia", "Pacemakers"], city: "San Francisco", rating: 4.8, phone: "+919000000102", upiId: "heartcare.chen@okicici", feeInr: 1200 },
  { slug: "aisha-rahman", name: "Dr. Aisha Rahman", role: "Cardiac Surgeon", exp: "19 yrs", tags: ["Bypass", "Valve Repair"], city: "Dubai", rating: 4.9, phone: "+919000000103", upiId: "heartcare.aisha@okicici", feeInr: 1500 },
  { slug: "rafael-ortiz", name: "Dr. Rafael Ortiz", role: "Preventive Cardiologist", exp: "14 yrs", tags: ["Lipidology", "Lifestyle"], city: "Madrid", rating: 4.7, phone: "+919000000104", upiId: "heartcare.rafael@okicici", feeInr: 700 },
  { slug: "naomi-park", name: "Dr. Naomi Park", role: "Non-Invasive Cardiologist", exp: "12 yrs", tags: ["Echo", "Nuclear Cardiology"], city: "Seoul", rating: 4.8, phone: "+919000000105", upiId: "heartcare.naomi@okicici", feeInr: 800 },
  { slug: "elena-rossi", name: "Dr. Elena Rossi", role: "Heart Failure Specialist", exp: "16 yrs", tags: ["HF", "Transplant"], city: "Milan", rating: 4.9, phone: "+919000000106", upiId: "heartcare.elena@okicici", feeInr: 1100 },
];

export const EMERGENCY_LINE = "+919000000100";

/** Build a UPI intent link (works with Google Pay, PhonePe, Paytm, BHIM…). */
export function buildUpiLink(opts: {
  upiId: string;
  payeeName: string;
  amount: number;
  note: string;
  ref: string;
  app?: "gpay" | "any";
}) {
  const params = new URLSearchParams({
    pa: opts.upiId,
    pn: opts.payeeName,
    am: String(opts.amount),
    cu: "INR",
    tn: opts.note,
    tr: opts.ref,
  });
  const scheme = opts.app === "gpay" ? "tez://upi/pay" : "upi://pay";
  return `${scheme}?${params.toString()}`;
}

export function upiQrImage(link: string) {
  return `https://api.qrserver.com/v1/create-qr-code/?size=220x220&data=${encodeURIComponent(link)}`;
}

export function newPaymentRef() {
  return `HC${Date.now().toString(36).toUpperCase()}${Math.floor(Math.random() * 900 + 100)}`;
}
