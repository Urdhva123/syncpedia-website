export class CustomerSafeError extends Error {
  status: number;
  expose: boolean;

  constructor(message: string, status = 400) {
    super(message);
    this.name = "CustomerSafeError";
    this.status = status;
    this.expose = true;
  }
}

export const SAFE = {
  signIn: "Sign-in is temporarily unavailable. Please try again shortly.",
  payment: "Payment could not be started. Please try again shortly.",
  paymentVerify: "Payment could not be verified. Please try again shortly.",
  unauthorized: "Unauthorized",
  notFound: "Not found",
  server: "Server error",
} as const;
