import { BrowserRouter, Link, Navigate, Route, Routes } from "react-router-dom";
import { PublicLayout } from "./components/layout/PublicLayout";
import { RequireAuth } from "./components/layout/RequireAuth";
import { AuthProvider } from "./lib/auth-context";
import { HomePage } from "./pages/public/HomePage";
import { AboutPage } from "./pages/public/AboutPage";
import { Listings, PropertyDetail } from "./dotnet/Marketplace";
import {
  Account,
  Authentication,
  Bookings,
  Messages,
  Notifications,
  Saved,
  Settings,
} from "./dotnet/Account";
import { Studio, PropertyEditor } from "./dotnet/Studio";
import { Admin } from "./dotnet/Admin";
export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route element={<PublicLayout />}>
            <Route index element={<HomePage />} />
            <Route path="about" element={<AboutPage />} />
            <Route path="properties" element={<Listings />} />
            <Route path="properties/:slug" element={<PropertyDetail />} />
            <Route path="login" element={<Authentication />} />
            <Route path="register" element={<Authentication register />} />
            <Route element={<RequireAuth />}>
              <Route path="account" element={<Account />} />
              <Route path="bookings" element={<Bookings />} />
              <Route path="saved" element={<Saved />} />
              <Route path="messages" element={<Messages />} />
              <Route path="notifications" element={<Notifications />} />
              <Route path="settings" element={<Settings />} />
            </Route>
            <Route element={<RequireAuth permission="dashboard.uploader" />}>
              <Route path="studio" element={<Studio />} />
              <Route path="studio/properties" element={<Studio />} />
              <Route
                path="studio/properties/new"
                element={<PropertyEditor />}
              />
              <Route
                path="studio/properties/:id/edit"
                element={<PropertyEditor />}
              />
              <Route
                path="studio/deals"
                element={<Navigate to="/bookings" replace />}
              />
            </Route>
            <Route element={<RequireAuth permission="dashboard.admin" />}>
              <Route path="admin" element={<Admin />} />
              <Route path="admin/reviews" element={<Admin />} />
              <Route path="admin/users" element={<Admin />} />
            </Route>
            <Route
              path="*"
              element={
                <section className="mx-auto max-w-xl space-y-4 p-10">
                  <h1 className="text-3xl font-semibold">Page unavailable</h1>
                  <p>This page is not part of the connected website.</p>
                  <Link className="underline" to="/">
                    Return home
                  </Link>
                </section>
              }
            />
          </Route>
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
