import { useCallback, useEffect, useRef, useState } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { Ctx } from "./ctx.js";
import { api } from "./api.js";
import Layout from "./Layout.jsx";
import Auth from "./pages/Auth.jsx";
import Dashboard from "./pages/Dashboard.jsx";
import NewVideo from "./pages/NewVideo.jsx";
import Calendar from "./pages/Calendar.jsx";
import Accounts from "./pages/Accounts.jsx";
import { ConfirmDialog, Logo, ToastViewport } from "./ui.jsx";

export default function App() {
  const [user, setUser] = useState(undefined); // undefined = still checking
  const [posts, setPosts] = useState([]);
  const [lastSynced, setLastSynced] = useState(null);
  const [toasts, setToasts] = useState([]);
  const [dialog, setDialog] = useState(null);
  const dialogResolver = useRef(null);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const toast = useCallback(
    (message, type = "success") => {
      const id = Date.now() + Math.random();
      setToasts((prev) => [...prev.slice(-3), { id, message, type }]);
      setTimeout(() => dismissToast(id), 4200);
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
    api.me().then(setUser).catch(() => setUser(null));
  }, []);

  const loadPosts = useCallback(
    () =>
      api
        .posts()
        .then((rows) => {
          setPosts(rows);
          setLastSynced(new Date());
        })
        .catch((e) => {
          if (e.status === 401) setUser(null);
        }),
    []
  );

  // Live updates: refresh the schedule every 5 seconds while the tab is visible
  useEffect(() => {
    if (!user) return;
    loadPosts();
    const t = setInterval(() => {
      if (!document.hidden) loadPosts();
    }, 5000);
    return () => clearInterval(t);
  }, [user?.username, loadPosts]);

  if (user === undefined) {
    return (
      <div className="grid min-h-screen place-items-center bg-bg px-6">
        <div className="flex flex-col items-center gap-4 text-center">
          <div className="relative">
            <div className="absolute -inset-3 rounded-2xl bg-accent/20 blur-xl" />
            <div className="relative animate-pulse">
              <Logo s={44} />
            </div>
          </div>
          <div>
            <div className="font-display text-lg font-bold tracking-tight text-ink">Reelclock</div>
            <p className="mt-1 text-xs font-medium text-mute">Loading your studio…</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <Ctx.Provider value={{ user, setUser, posts, loadPosts, lastSynced, toast, confirm }}>
      <Routes>
        {!user ? (
          <>
            <Route path="/login" element={<Auth mode="login" />} />
            <Route path="/register" element={<Auth mode="register" />} />
            <Route path="*" element={<Navigate to="/login" replace />} />
          </>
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
