/**
 * Phone sign-in needs an SMS/WhatsApp provider (sender-ID registration in Egypt takes time), so it is off until
 * that exists: the screens start on email and hide the phone/email switch. Set NEXT_PUBLIC_AUTH_PHONE=true to show it.
 */
export const AUTH_PHONE_ENABLED = process.env.NEXT_PUBLIC_AUTH_PHONE === "true";
