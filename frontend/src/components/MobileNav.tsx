import { NavLink } from "react-router-dom";
import { Users, Globe2, MessageSquare, MapPin, FolderKanban, ListChecks } from "lucide-react";
import { cn } from "../lib/utils";

const nav = [
  { to: "/", label: "Personnel", icon: Users, end: true },
  { to: "/projects", label: "Projects", icon: FolderKanban },
  { to: "/tasks", label: "Tasks", icon: ListChecks },
  { to: "/community", label: "Community", icon: Globe2 },
  { to: "/chat", label: "Chat", icon: MessageSquare },
  { to: "/regions", label: "Regions", icon: MapPin },
];

export function MobileNav() {
  return (
    <nav className="fixed inset-x-0 bottom-0 z-20 flex overflow-x-auto border-t border-line bg-base-soft/90 backdrop-blur-xl md:hidden">
      {nav.map(({ to, label, icon: Icon, end }) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          className={({ isActive }) =>
            cn(
              "flex min-w-[64px] flex-1 flex-col items-center gap-1 py-2.5 text-[10px] font-medium",
              isActive ? "text-signal" : "text-ink-faint"
            )
          }
        >
          <Icon size={17} strokeWidth={1.75} />
          {label}
        </NavLink>
      ))}
    </nav>
  );
}
