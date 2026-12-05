import { AppNav } from "@/components/app/app-nav";
import { CardEditorProvider } from "@/components/card-editor/card-editor-provider";
import type { CurrentUser } from "@/modules/identity/schema";

/** Navigation and the card popup around a signed-in page. */
export function SignedInShell({ user, children }: { user: CurrentUser; children: React.ReactNode }) {
    return (
        <CardEditorProvider user={user}>
            <div className="min-h-dvh">
                <AppNav user={user} />
                <main className="md:ms-[4.5rem] lg:ms-60">{children}</main>
            </div>
        </CardEditorProvider>
    );
}
