interface InitializePaymentParams {
  email: string;
  amount: number; // in Naira
  reference: string;
  callbackUrl?: string;
  metadata?: Record<string, any>;
}

interface PaystackInitResponse {
  success: boolean;
  authorizationUrl?: string;
  accessCode?: string;
  reference: string;
  isMock?: boolean;
  error?: string;
}

interface PaystackVerifyResponse {
  success: boolean;
  status: "success" | "failed" | "abandoned" | "pending";
  amount?: number; // in Naira
  currency?: string;
  reference: string;
  paidAt?: Date;
  channel?: string;
  customerEmail?: string;
  metadata?: Record<string, any>;
  isMock?: boolean;
  error?: string;
}

export async function initializePaystackTransaction({
  email,
  amount,
  reference,
  callbackUrl,
  metadata = {},
}: InitializePaymentParams): Promise<PaystackInitResponse> {
  const secretKey = process.env.PAYSTACK_SECRET_KEY;
  const isRealKey = secretKey && secretKey.startsWith("sk_") && secretKey !== "sk_test_paystack_secret_key";

  // Amount in kobo for Paystack
  const amountInKobo = Math.round(amount * 100);

  if (isRealKey) {
    try {
      const res = await fetch("https://api.paystack.co/transaction/initialize", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${secretKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email,
          amount: amountInKobo,
          reference,
          callback_url: callbackUrl,
          metadata,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.status) {
        return {
          success: false,
          reference,
          error: data.message || "Failed to initialize Paystack transaction",
        };
      }

      return {
        success: true,
        authorizationUrl: data.data.authorization_url,
        accessCode: data.data.access_code,
        reference: data.data.reference,
        isMock: false,
      };
    } catch (err: any) {
      console.error("[Paystack Initialize Error]", err);
      return {
        success: false,
        reference,
        error: err?.message || "Paystack connection error",
      };
    }
  }

  // Sandbox / Test fallback URL
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  const mockAuthorizationUrl = `${appUrl}/admin/subscription?simulated_paystack_ref=${reference}&amount=${amount}`;

  return {
    success: true,
    authorizationUrl: mockAuthorizationUrl,
    reference,
    isMock: true,
  };
}

export async function verifyPaystackTransaction(
  reference: string
): Promise<PaystackVerifyResponse> {
  const secretKey = process.env.PAYSTACK_SECRET_KEY;
  const isRealKey = secretKey && secretKey.startsWith("sk_") && secretKey !== "sk_test_paystack_secret_key";

  if (isRealKey) {
    try {
      const res = await fetch(`https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${secretKey}`,
          "Content-Type": "application/json",
        },
      });

      const data = await res.json();
      if (!res.ok || !data.status) {
        return {
          success: false,
          status: "failed",
          reference,
          error: data.message || "Transaction verification failed",
        };
      }

      const tx = data.data;
      return {
        success: tx.status === "success",
        status: tx.status,
        amount: tx.amount ? tx.amount / 100 : 0, // convert kobo to Naira
        currency: tx.currency,
        reference: tx.reference,
        paidAt: tx.paid_at ? new Date(tx.paid_at) : new Date(),
        channel: tx.channel,
        customerEmail: tx.customer?.email,
        metadata: tx.metadata,
        isMock: false,
      };
    } catch (err: any) {
      console.error("[Paystack Verification Error]", err);
      return {
        success: false,
        status: "failed",
        reference,
        error: err?.message || "Verification request failed",
      };
    }
  }

  // Mock / Sandbox verification
  return {
    success: true,
    status: "success",
    amount: 5000,
    currency: "NGN",
    reference,
    paidAt: new Date(),
    channel: "card",
    isMock: true,
  };
}
