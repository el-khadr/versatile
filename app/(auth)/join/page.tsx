import type { Metadata } from "next";
import { AuthSplitShell } from "@/components/auth/auth-split-shell";

export const metadata: Metadata = {
    title: "Join",
};

export default function JoinPage() {
    return <AuthSplitShell initialMode="join" sideOn="left" />;
}