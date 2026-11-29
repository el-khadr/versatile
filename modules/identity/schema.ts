import { z } from "zod";
import { handleSchema } from "@/modules/showcase/schema";

/** The signed-in user as the UI needs it (navigation, account menu, settings). */
export const currentUserSchema = z.object({
    id: z.string().min(1),
    displayName: z.string().min(1).max(80),
    handle: handleSchema,
    avatarKey: z.string().nullable(),
    phone: z.string().nullable(),
    email: z.string().nullable(),
});
export type CurrentUser = z.infer<typeof currentUserSchema>;
