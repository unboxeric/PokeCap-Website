export {};

declare global {
  /**
   * Shape of the custom claim added in Clerk Dashboard → Sessions →
   * Customize session token:  { "metadata": "{{user.public_metadata}}" }
   */
  interface CustomJwtSessionClaims {
    metadata?: {
      role?: "admin" | "staff";
    };
  }
}
