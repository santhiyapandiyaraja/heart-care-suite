export interface RazorpayCheckoutResult {
  razorpay_payment_id: string;
  razorpay_signature: string;
}

export interface RazorpayCheckoutOptions {
  key: string;
  amount: number;
  currency: string;
  name: string;
  description: string;
  order_id: string;
  handler: (result: RazorpayCheckoutResult) => void;
  modal?: { ondismiss?: () => void };
  theme?: { color?: string };
}

export type RazorpayConstructor = new (options: RazorpayCheckoutOptions) => {
  open: () => void;
};

export function loadRazorpay(): Promise<RazorpayConstructor | null> {
  return new Promise((resolve) => {
    const browser = window as unknown as { Razorpay?: RazorpayConstructor };
    if (browser.Razorpay) {
      resolve(browser.Razorpay);
      return;
    }

    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.onload = () => resolve(browser.Razorpay ?? null);
    script.onerror = () => resolve(null);
    document.body.appendChild(script);
  });
}