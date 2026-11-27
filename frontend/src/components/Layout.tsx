import { Outlet } from "react-router-dom";
import { Sidebar } from "./Sidebar";
import { MobileNav } from "./MobileNav";

export function Layout() {
  return (
    <div className="min-h-screen">
      <Sidebar />
      <MobileNav />
      <main className="min-h-screen px-4 pb-20 pt-6 md:ml-60 md:px-10 md:pb-10 md:pt-10">
        <div className="mx-auto max-w-6xl">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
