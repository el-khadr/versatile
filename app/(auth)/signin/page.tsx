import type { Metadata } from "next";
import { AuthSplitShell } from "@/components/auth/auth-split-shell";

export const metadata: Metadata = {
    title: "Sign in",
};

export default function SignInPage() {
    return <AuthSplitShell initialMode="signin" sideOn="left" />;
}