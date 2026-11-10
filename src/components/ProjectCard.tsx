import Link from "next/link";
import { StageBadge } from "./StageBadge";
import type { ProjectListItem } from "@/lib/types";

export function ProjectCard({ item }: { item: ProjectListItem }) {
  return (
    <Link
      href={`/projects/${item.id}`}
      className="card-hover block rounded-2xl overflow-hidden bg-white border border-gomguk-200"
    >
      <div className="aspect-[16/9] bg-gomguk-100 overflow-hidden">
        {item.thumbnailUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={item.thumbnailUrl}
            alt={item.title}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-4xl">
            🍲
          </div>
        )}
      </div>
      <div className="p-4">
        <div className="mb-2">
          <StageBadge stage={item.stage} />
        </div>
        <h2 className="font-bold text-lg mb-1 line-clamp-2">{item.title}</h2>
        <p className="text-sm text-gomguk-600 line-clamp-2">{item.summary}</p>
      </div>
    </Link>
  );
}
