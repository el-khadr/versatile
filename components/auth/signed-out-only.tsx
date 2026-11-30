import { redirect } from "next/navigation";
import { getCurrentUser } from "@/modules/identity/current-user";

/** Sends visitors who already have a valid session to the app instead of showing sign in / join. */
export async function SignedOutOnly({ children }: { children: React.ReactNode }) {
    if (await getCurrentUser()) redirect("/explore");
    return <>{children}</>;
}
