import { appendFile, mkdir } from "node:fs/promises";
import path from "node:path";
import { env } from "@/lib/env";

export type OtpType = "sign-in" | "email-verification" | "forget-password" | "change-email";

type Message = { to: string; subject: string; text: string };

const OTP_COPY: Record<OtpType, { en: string; ar: string }> = {
    "email-verification": { en: "confirm your email", ar: "تأكيد بريدك الإلكتروني" },
    "forget-password": { en: "reset your password", ar: "إعادة تعيين كلمة المرور" },
    "sign-in": { en: "sign in", ar: "تسجيل الدخول" },
    "change-email": { en: "change your email", ar: "تغيير بريدك الإلكتروني" },
};

/** Sends through Resend when RESEND_API_KEY is set; otherwise (development/test) logs and appends to .data/outbox.jsonl. */
async function deliver(message: Message) {
    const config = env();

    if (config.RESEND_API_KEY) {
        const response = await fetch("https://api.resend.com/emails", {
            method: "POST",
            headers: { Authorization: `Bearer ${config.RESEND_API_KEY}`, "Content-Type": "application/json" },
            body: JSON.stringify({ from: config.EMAIL_FROM, to: [message.to], subject: message.subject, text: message.text }),
        });
        if (!response.ok) throw new Error(`Resend responded ${response.status}: ${await response.text()}`);
        return;
    }

    if (config.NODE_ENV === "production") throw new Error("RESEND_API_KEY is required to send email in production");

    console.info(`[email] to=${message.to} subject="${message.subject}"\n${message.text}`);
    const file = path.join(process.cwd(), ".data", "outbox.jsonl");
    await mkdir(path.dirname(file), { recursive: true });
    await appendFile(file, `${JSON.stringify({ at: new Date().toISOString(), ...message })}\n`);
}

/** One-time code email (bilingual: the visitor's language is not known on the server at this point). */
export function sendOtpEmail({ to, otp, type }: { to: string; otp: string; type: OtpType }) {
    const purpose = OTP_COPY[type];
    return deliver({
        to,
        subject: `Versatile: ${otp}`,
        text: [
            `Your Versatile code to ${purpose.en} is ${otp}.`,
            "It expires in 10 minutes. If you did not request it, you can ignore this email.",
            "",
            `رمزك في Versatile لـ${purpose.ar} هو ${otp}.`,
            "تنتهي صلاحيته خلال 10 دقائق. إن لم تطلبه فتجاهل هذه الرسالة.",
        ].join("\n"),
    });
}

/** Sent when someone tries to join with an address that already has an account (instead of telling them on screen). */
export function sendExistingAccountEmail({ to }: { to: string }) {
    return deliver({
        to,
        subject: "Versatile",
        text: [
            "Someone tried to create a Versatile account with this email, but you already have one.",
            "If it was you, sign in or use \"Forgot password?\". If not, you can ignore this email.",
            "",
            "حاول أحدهم إنشاء حساب في Versatile بهذا البريد، لكن لديك حساباً بالفعل.",
            "إن كنت أنت فسجّل الدخول أو استخدم \"نسيت كلمة المرور؟\". وإن لم تكن أنت فتجاهل هذه الرسالة.",
        ].join("\n"),
    });
}
