import type { CurrentUser } from "./schema";

/** Placeholder session until real authentication lands (M2). */
export async function getCurrentUser(): Promise<CurrentUser> {
    return {
        id: "user_me",
        displayName: "Abdul El-Khadr",
        handle: "el-khadr",
        avatarKey: "mock/khadr.jfif",
        phone: null,
        email: null,
    };
}
