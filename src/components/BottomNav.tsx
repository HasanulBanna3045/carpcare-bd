"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Waves,
  Droplets,
  ScanLine,
  Menu,
} from "lucide-react";
import { useLang } from "./LanguageProvider";
import type { TKey } from "@/lib/i18n";

/**
 * Bottom navigation for phones.
 *
 * Five large targets covering the screens farmers use daily; the last one
 * opens the full menu for everything else. Hidden on desktop, where the
 * sidebar already provides navigation.
 */

const ITEMS: { href: string; key: TKey; icon: typeof Waves }[] = [
  { href: "/dashboard", key: "dashboard", icon: LayoutDashboard },
  { href: "/my-farm", key: "myFarm", icon: Waves },
  { href: "/water-quality", key: "waterQuality", icon: Droplets },
  { href: "/scanner", key: "aiFish", icon: ScanLine },
];

export default function BottomNav({ onOpenMenu }: { onOpenMenu: () => void }) {
  const pathname = usePathname();
  const { t } = useLang();

  const isActive = (href: string) =>
    href === "/dashboard" ? pathname === "/dashboard" : pathname.startsWith(href);

  return (
    <nav
      className="bottom-nav md:hidden"
      aria-label={t("menu")}
    >
      {ITEMS.map((it) => {
        const Icon = it.icon;
        const active = isActive(it.href);
        return (
          <Link
            key={it.href}
            href={it.href}
            className={`bottom-nav-item ${active ? "active" : ""}`}
            aria-current={active ? "page" : undefined}
          >
            <Icon size={23} className="shrink-0" />
            <span className="bottom-nav-label">{t(it.key)}</span>
          </Link>
        );
      })}

      <button
        type="button"
        onClick={onOpenMenu}
        className="bottom-nav-item"
        aria-label={t("menu")}
      >
        <Menu size={23} className="shrink-0" />
        <span className="bottom-nav-label">{t("more")}</span>
      </button>
    </nav>
  );
}
