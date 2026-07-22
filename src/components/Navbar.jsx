import { Link, NavLink, useNavigate } from "react-router-dom";
import { useState } from "react";
import { LogOut, Menu, X } from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";
import LiveIndicator from "./LiveIndicator.jsx";

const linkClass = ({ isActive }) =>
  `text-sm font-medium transition-colors ${isActive ? "text-marigold-400" : "text-paper/60 hover:text-paper"}`;

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate("/");
    setOpen(false);
  };

  return (
    <header className="sticky top-0 z-50 bg-char-950/85 backdrop-blur-md border-b border-char-700/60">
      <div className="max-w-6xl mx-auto px-5 h-16 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2 font-display font-bold text-lg text-paper">
          <span className="text-2xl leading-none">♻️</span>
          ZeroWaste
        </Link>

        <nav className="hidden md:flex items-center gap-7">
          <NavLink to="/browse" className={linkClass}>Browse food</NavLink>
          {user?.role === "DONOR" && <NavLink to="/donate" className={linkClass}>Donate</NavLink>}
          {user?.role === "ADMIN" && <NavLink to="/admin" className={linkClass}>Admin</NavLink>}
          <LiveIndicator />
          {user ? (
            <div className="flex items-center gap-4 pl-4 border-l border-char-700">
              <span className="text-sm text-paper/70">{user.organizationName || user.name}</span>
              <button onClick={handleLogout} className="text-paper/50 hover:text-clay-400 transition-colors" aria-label="Log out">
                <LogOut size={17} />
              </button>
            </div>
          ) : (
            <Link to="/login" className="text-sm font-medium bg-marigold-500 hover:bg-marigold-600 text-char-950 px-4 py-2 rounded-lg transition-colors">
              Log in
            </Link>
          )}
        </nav>

        <button className="md:hidden text-paper" onClick={() => setOpen(!open)} aria-label="Toggle menu">
          {open ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>

      {open && (
        <nav className="md:hidden flex flex-col gap-4 px-5 pb-5 border-t border-char-700/60 pt-4">
          <NavLink to="/browse" className={linkClass} onClick={() => setOpen(false)}>Browse food</NavLink>
          {user?.role === "DONOR" && <NavLink to="/donate" className={linkClass} onClick={() => setOpen(false)}>Donate</NavLink>}
          {user?.role === "ADMIN" && <NavLink to="/admin" className={linkClass} onClick={() => setOpen(false)}>Admin</NavLink>}
          <LiveIndicator />
          {user ? (
            <button onClick={handleLogout} className="text-left text-sm text-clay-400 flex items-center gap-2">
              <LogOut size={16} /> Log out ({user.organizationName || user.name})
            </button>
          ) : (
            <Link to="/login" onClick={() => setOpen(false)} className="text-sm font-medium bg-marigold-500 text-char-950 px-4 py-2 rounded-lg text-center">
              Log in
            </Link>
          )}
        </nav>
      )}
    </header>
  );
}
