import { useCallback, useEffect, useState } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { Ctx } from "./ctx.js";
import { api } from "./api.js";
import Layout from "./Layout.jsx";
import Auth from "./pages/Auth.jsx";
import Dashboard from "./pages/Dashboard.jsx";
import NewVideo from "./pages/NewVideo.jsx";
import Calendar from "./pages/Calendar.jsx";
import Accounts from "./pages/Accounts.jsx";

export default function App() {
  const [user, setUser] = useState(undefined); // undefined = still checking
  const [posts, setPosts] = useState([]);
  useEffect(() => { api.me().then(setUser).catch(() => setUser(null)); }, []);
  const loadPosts = useCallback(
    () => api.posts().then(setPosts).catch((e) => { if (e.status === 401) setUser(null); }), []);
  // Live updates: refresh the schedule every 5 seconds while the tab is visible
  useEffect(() => {
    if (!user) return;
    loadPosts();
    const t = setInterval(() => { if (!document.hidden) loadPosts(); }, 5000);
    return () => clearInterval(t);
  }, [user?.username, loadPosts]);
  if (user === undefined) return <div className="grid min-h-screen place-items-center text-mute">Loading…</div>;
  return (
    <Ctx.Provider value={{ user, setUser, posts, loadPosts }}>
      <Routes>
        {!user ? (<>
          <Route path="/login" element={<Auth mode="login" />} />
          <Route path="/register" element={<Auth mode="register" />} />
          <Route path="*" element={<Navigate to="/login" replace />} />
        </>) : (
          <Route element={<Layout />}>
            <Route index element={<Dashboard />} />
            <Route path="new" element={<NewVideo />} />
            <Route path="calendar" element={<Calendar />} />
            <Route path="accounts" element={<Accounts />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        )}
      </Routes>
    </Ctx.Provider>
  );
}
