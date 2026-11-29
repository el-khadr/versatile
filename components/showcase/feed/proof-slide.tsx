"use client";

import { AudioSlide, ImageSlide, VideoSlide } from "@/components/showcase/feed/media-slides";
import { LinkSlide, UpdateSlide } from "@/components/showcase/feed/text-slides";
import type { Proof } from "@/modules/showcase/schema";

/** One carousel slide of a post; picks the layout by proof kind. */
export function ProofSlide({ proof, active }: { proof: Proof; active: boolean }) {
    switch (proof.kind) {
        case "image":
            return <ImageSlide proof={proof} />;
        case "video":
            return <VideoSlide proof={proof} active={active} />;
        case "audio":
            return <AudioSlide proof={proof} active={active} />;
        case "link":
            return <LinkSlide proof={proof} />;
        case "update":
            return <UpdateSlide proof={proof} />;
    }
}
