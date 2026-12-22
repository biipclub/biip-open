import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import type { Project } from "@connect/shared";
import { api } from "../lib/api";
import { hostOf } from "../lib/format";
import { keys, useMe } from "../lib/queries";

type Shot = Pick<Project, "name" | "tagline" | "url" | "preview">;

function usePreview(project: Shot) {
  // /preview pede sessão: visitante fica com o cartão de cor + nome.
  const me = useMe();
  const fetched = useQuery({
    queryKey: keys.preview(project.url),
    queryFn: async () => api.preview(project.url),
    enabled: !project.preview && !!me,
    staleTime: Infinity,
    retry: false,
  });
  return { preview: project.preview ?? fetched.data ?? null, loading: !project.preview && !!me && fetched.isPending };
}

export function ProjectShot({ project, className = "", chrome = true }: { project: Shot; className?: string; chrome?: boolean }) {
  const { preview, loading } = usePreview(project);
  const [broken, setBroken] = useState(false);
  const color = preview?.color ?? "#d9a248";
  const image = broken ? null : (preview?.shot ?? preview?.image);
  return (
    <div className={`@container relative flex aspect-[16/10] flex-col overflow-hidden rounded-[14px] bg-card shadow-card ${className}`}>
      {chrome && (
        <div className="flex h-[clamp(16px,7cqw,34px)] shrink-0 items-center gap-[clamp(3px,1.2cqw,7px)] border-b border-line bg-well px-[clamp(6px,2.6cqw,14px)]">
          <i className="size-[clamp(5px,1.7cqw,11px)] rounded-full bg-[#ff5f57]" />
          <i className="size-[clamp(5px,1.7cqw,11px)] rounded-full bg-[#febc2e]" />
          <i className="size-[clamp(5px,1.7cqw,11px)] rounded-full bg-[#28c840]" />
          <span className="mx-auto max-w-[50%] truncate rounded-full bg-fill px-[clamp(6px,2.4cqw,12px)] text-[clamp(7px,2.3cqw,12.5px)] leading-[1.8] text-mute">
            {hostOf(project.url)}
          </span>
        </div>
      )}
      {loading ? (
        <div className="min-h-0 flex-1 animate-pulse bg-well" />
      ) : image ? (
        <img
          src={image}
          alt={`página de ${project.name}`}
          onError={() => setBroken(true)}
          className="min-h-0 w-full flex-1 bg-white object-cover object-top"
          loading="lazy"
          decoding="async"
        />
      ) : (
        <div className="relative min-h-0 flex-1 overflow-hidden bg-white">
          <div className="flex items-center justify-between px-[6%] pt-[5%]">
            <span className="flex items-center gap-[1.4cqw] text-[3.8cqw] font-semibold tracking-tight" style={{ color }}>
              <i className="size-[3.8cqw] rounded-[1.1cqw]" style={{ background: color }} />
              {project.name}
            </span>
            <span className="flex gap-[2cqw]">
              <i className="h-[1.4cqw] w-[6cqw] rounded-full bg-black/8" />
              <i className="h-[1.4cqw] w-[6cqw] rounded-full bg-black/8" />
              <i className="h-[3.6cqw] w-[10cqw] rounded-full" style={{ background: color }} />
            </span>
          </div>
          <div className="grid gap-[2cqw] px-[6%] pt-[8%]">
            <p className="max-w-[72%] text-[6cqw] leading-[1.05] font-semibold tracking-[-0.035em] text-[#1d1d1f]">
              {project.tagline || project.name}
            </p>
            <i className="h-[1.6cqw] w-[48%] rounded-full bg-black/8" />
            <span className="mt-[1.6cqw] h-[6.4cqw] w-[24cqw] rounded-full" style={{ background: color }} />
          </div>
          <div className="absolute right-[-4%] bottom-[-12%] h-[56%] w-[46%] rounded-[2.4cqw] bg-white shadow-[0_0_0_1px_rgb(0_0_0/0.06),0_2cqw_5cqw_-2cqw_rgb(0_0_0/0.2)]">
            <div className="grid gap-[1.4cqw] p-[8%]">
              <i className="h-[2cqw] w-[40%] rounded-full" style={{ background: color, opacity: 0.85 }} />
              <i className="h-[1.4cqw] w-[78%] rounded-full bg-black/6" />
              <div className="mt-[2cqw] flex items-end gap-[1.8cqw]">
                {[40, 64, 52, 80, 70].map((h, i) => (
                  <i
                    key={i}
                    className="w-[12%] rounded-[0.8cqw]"
                    style={{ height: `${h / 7}cqw`, background: color, opacity: 0.3 + i * 0.14 }}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
