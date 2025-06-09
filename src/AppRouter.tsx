import { BrowserRouter, Route, Routes } from "react-router-dom";
import { ScrollToTop } from "@/components/ScrollToTop";

import Index from "./pages/Index";
import NipRedirect from "./pages/NipRedirect";
import CreateNipPage from "./pages/CreateNipPage";
import EditNipPage from "./pages/EditNipPage";
import MyNipsPage from "./pages/MyNipsPage";
import NotificationsPage from "./pages/NotificationsPage";
import KindPage from "./pages/KindPage";
import Nip19Page from "./pages/Nip19Page";
import AppsPage from "./pages/AppsPage";
import SubmitAppPage from "./pages/SubmitAppPage";
import MyAppsPage from "./pages/MyAppsPage";
import EditAppPage from "./pages/EditAppPage";
import NotFound from "./pages/NotFound";

export function AppRouter() {
  return (
    <BrowserRouter>
      <ScrollToTop />
      <Routes>
        <Route path="/" element={<Index />} />
        <Route path="/nip/:id" element={<NipRedirect />} />
        <Route path="/create" element={<CreateNipPage />} />
        <Route path="/edit/:naddr" element={<EditNipPage />} />
        <Route path="/my-nips" element={<MyNipsPage />} />
        <Route path="/notifications" element={<NotificationsPage />} />
        <Route path="/apps" element={<AppsPage />} />
        <Route path="/apps/submit" element={<SubmitAppPage />} />
        <Route path="/my-apps" element={<MyAppsPage />} />
        <Route path="/apps/edit/:naddr" element={<EditAppPage />} />
        <Route path="/kind/:k" element={<KindPage />} />
        <Route path="/:nip19" element={<Nip19Page />} />
        {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
        <Route path="*" element={<NotFound />} />
      </Routes>
    </BrowserRouter>
  );
}
export default AppRouter;