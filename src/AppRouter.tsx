import { BrowserRouter, Route, Routes, Navigate } from "react-router-dom";
import { ScrollToTop } from "@/components/ScrollToTop";

import Index from "./pages/Index";
import NipRedirect from "./pages/NipRedirect";
import CreateNipPage from "./pages/CreateNipPage";
import EditNipPage from "./pages/EditNipPage";
import MyContentPage from "./pages/MyContentPage";
import NotificationsPage from "./pages/NotificationsPage";
import KindPage from "./pages/KindPage";
import Nip19Page from "./pages/Nip19Page";
import AppsPage from "./pages/AppsPage";
import SubmitAppPage from "./pages/SubmitAppPage";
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
        <Route path="/my-content" element={<MyContentPage />} />
        {/* Redirect old routes to new combined page */}
        <Route path="/my-nips" element={<Navigate to="/my-content" replace />} />
        <Route path="/my-apps" element={<Navigate to="/my-content" replace />} />
        <Route path="/notifications" element={<NotificationsPage />} />
        <Route path="/apps" element={<AppsPage />} />
        <Route path="/apps/submit" element={<SubmitAppPage />} />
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