import { Routes, Route } from "react-router-dom";
import Navbar from "./components/Navbar.jsx";
import ProtectedRoute from "./components/ProtectedRoute.jsx";
import Landing from "./pages/Landing.jsx";
import Login from "./pages/Login.jsx";
import Register from "./pages/Register.jsx";
import Browse from "./pages/Browse.jsx";
import Donate from "./pages/Donate.jsx";
import Admin from "./pages/Admin.jsx";
import NotFound from "./pages/NotFound.jsx";

export default function App() {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1">
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/browse" element={<Browse />} />
          <Route
            path="/donate"
            element={
              <ProtectedRoute roles={["DONOR", "ADMIN"]}>
                <Donate />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin"
            element={
              <ProtectedRoute roles={["ADMIN"]}>
                <Admin />
              </ProtectedRoute>
            }
          />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      <footer className="border-t border-char-700/60 py-6">
        <div className="max-w-6xl mx-auto px-5 text-xs text-paper/40 flex flex-wrap justify-between gap-2">
          <span>ZeroWaste Network — Varanasi, Lucknow & Balrampur</span>
          <span>Built to outrun the clock on surplus food.</span>
        </div>
      </footer>
    </div>
  );
}
