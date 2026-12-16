import { Link } from "@tanstack/react-router";
import { Play } from "lucide-react";

import type { FeedVideo } from "@/lib/api";
import { formatCount } from "@/lib/rules";

export function VideoGrid({ videos }: { videos: FeedVideo[] }) {
  return (
    <ul className="grid grid-cols-3 gap-1">
      {videos.map((video) => (
        <li key={video.id}>
          <Link
            to="/v/$videoId"
            params={{ videoId: video.id }}
            aria-label={video.caption ? `Play video: ${video.caption}` : "Play video"}
            className="group relative block aspect-[9/16] overflow-hidden rounded-lg bg-muted"
          >
            {video.thumbnail_url ? (
              <img
                src={video.thumbnail_url}
                alt=""
                loading="lazy"
                className="size-full object-cover transition-transform duration-300 group-hover:scale-105"
              />
            ) : (
              <span className="flex size-full items-center justify-center bg-brand-gradient opacity-60" />
            )}
            <span className="absolute inset-x-0 bottom-0 flex items-center gap-1 bg-linear-to-t from-scrim to-transparent px-2 pt-6 pb-1.5 text-xs font-semibold text-on-media">
              <Play className="size-3 fill-current" />
              {formatCount(video.views_count)}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
