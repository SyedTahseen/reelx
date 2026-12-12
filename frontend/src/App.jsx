import { useCallback, useEffect, useRef, useState } from "react";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import { Ctx } from "./ctx.js";
import { api } from "./api.js";
import Layout from "./Layout.jsx";
import Auth from "./pages/Auth.jsx";
import Dashboard from "./pages/Dashboard.jsx";
import NewVideo from "./pages/NewVideo.jsx";
import Calendar from "./pages/Calendar.jsx";
import Accounts from "./pages/Accounts.jsx";
import Admin from "./pages/Admin.jsx";
import AdminLogin from "./pages/AdminLogin.jsx";
import PendingAccess from "./pages/PendingAccess.jsx";
import { DataDeletion, PrivacyPolicy, TermsOfService } from "./pages/Legal.jsx";
import { ConfirmDialog, Logo, ToastViewport } from "./ui.jsx";

const LEGAL_PATHS = new Set(["/privacy", "/privacy-policy", "/terms", "/terms-of-service", "/data-deletion"]);

export default function App() {
  const { pathname } = useLocation();
  const isAdminRoute = pathname === "/admin" || pathname.startsWith("/admin/");
  const isLegalRoute = LEGAL_PATHS.has(pathname);

  const [user, setUser] = useState(undefined);
  const [posts, setPosts] = useState([]);
  const [toasts, setToasts] = useState([]);
  const [dialog, setDialog] = useState(null);
  const dialogResolver = useRef(null);

  const isApproved = Boolean(user && user.status === "approved");

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const toast = useCallback(
    (message, type = "success") => {
      const id = Date.now() + Math.random();
      setToasts((prev) => [...prev.slice(-3), { id, message, type }]);
      setTimeout(() => dismissToast(id), 4000);
    },
    [dismissToast]
  );

  const confirm = useCallback((opts) => {
    return new Promise((resolve) => {
      dialogResolver.current = resolve;
      setDialog(opts);
    });
  }, []);

  const handleDialogClose = useCallback((result) => {
    setDialog(null);
    dialogResolver.current?.(result);
    dialogResolver.current = null;
  }, []);

  useEffect(() => {
    if (isAdminRoute) return;
    if (user !== undefined) return;
    api.me().then(setUser).catch(() => setUser(null));
  }, [isAdminRoute, user]);

  const loadPosts = useCallback(
    () =>
      api
        .posts()
        .then(setPosts)
        .catch((e) => {
          if (e.status === 401) setUser(null);
          else if (e.status === 403) api.me().then(setUser).catch(() => setUser(null));
        }),
    []
  );

  useEffect(() => {
    if (isAdminRoute || !isApproved) {
      if (!isApproved) setPosts([]);
      return;
    }
    loadPosts();
    const t = setInterval(() => {
      if (!document.hidden) loadPosts();
    }, 5000);
    return () => clearInterval(t);
  }, [user?.username, isApproved, isAdminRoute, loadPosts]);

  if (!isAdminRoute && !isLegalRoute && user === undefined) {
    return (
      <div className="grid min-h-screen place-items-center bg-bg px-6">
        <div className="flex items-center gap-2.5 text-sm font-medium text-mute">
          <Logo s={22} />
          <span>Reelclock</span>
        </div>
      </div>
    );
  }

  return (
    <Ctx.Provider value={{ user, setUser, posts, loadPosts, toast, confirm }}>
      <Routes>
        <Route path="/privacy" element={<PrivacyPolicy />} />
        <Route path="/privacy-policy" element={<Navigate to="/privacy" replace />} />
        <Route path="/terms" element={<TermsOfService />} />
        <Route path="/terms-of-service" element={<Navigate to="/terms" replace />} />
        <Route path="/data-deletion" element={<DataDeletion />} />
        <Route path="/admin/login" element={<AdminLogin />} />
        <Route path="/admin" element={<Admin />} />
        <Route path="/admin/*" element={<Navigate to="/admin" replace />} />
        {!user ? (
          <>
            <Route path="/" element={<Auth mode="login" />} />
            <Route path="/login" element={<Auth mode="login" />} />
            <Route path="/register" element={<Auth mode="register" />} />
            <Route path="*" element={<Navigate to="/login" replace />} />
          </>
        ) : !isApproved ? (
          <Route path="*" element={<PendingAccess />} />
        ) : (
          <Route element={<Layout />}>
            <Route index element={<Dashboard />} />
            <Route path="new" element={<NewVideo />} />
            <Route path="calendar" element={<Calendar />} />
            <Route path="accounts" element={<Accounts />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        )}
      </Routes>
      <ToastViewport toasts={toasts} dismiss={dismissToast} />
      <ConfirmDialog dialog={dialog} onClose={handleDialogClose} />
    </Ctx.Provider>
  );
}
