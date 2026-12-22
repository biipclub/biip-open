import { GithubLogo } from "@phosphor-icons/react";
import { Link } from "@tanstack/react-router";
import { useGo } from "../../components/Href";
import { PixelButton } from "../../components/PixelButton";
import { useMe } from "../../lib/queries";
import { Account } from "../profile/Account";
import { SkyButton } from "../start/SkyButton";
import { CREAM, INK, BRAND_FONT } from "../start/pixel";

const pixelText = ["2px 0", "-2px 0", "0 2px", "0 -2px"].map((at) => `${at} 0 ${INK}`).join(", ");

const GITHUB = "https://github.com/biipclub/biip-open";

export function ArenaBar() {
  const go = useGo();
  const admin = useMe()?.role === "admin";
  return (
    <header className="relative z-20 flex items-center justify-between gap-3">
      <Link
        to="/"
        aria-label="biip.club, voltar pra entrada"
        className="text-[26px] leading-none font-bold sm:text-[32px]"
        style={{ fontFamily: BRAND_FONT, color: CREAM, textShadow: `${pixelText}, 0 5px 0 ${INK}` }}
      >
        biip.club
      </Link>
      <nav aria-label="principal" className="flex items-center gap-3 sm:gap-4">
        <PixelButton icon={GithubLogo} href={GITHUB} className={`${admin ? "max-sm:hidden" : ""}max-[1799px]:px-2.5`}>
          <span className="max-[1799px]:sr-only">GitHub</span>
        </PixelButton>
        {admin && (
          <PixelButton art="coroa" onClick={() => go("/admin")} className="max-[1799px]:px-2.5">
            <span className="max-[1799px]:sr-only">Administrar</span>
          </PixelButton>
        )}
        <SkyButton />
        <Account />
      </nav>
    </header>
  );
}
