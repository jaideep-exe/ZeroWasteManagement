import { useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import { useToast } from "../context/ToastContext.jsx";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const { login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const user = await login(email, password);
      toast.success(`Welcome back, ${user.organizationName || user.name}.`);
      navigate(location.state?.from || "/browse");
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemo = (demoEmail) => {
    setEmail(demoEmail);
    setPassword("password123");
  };

  return (
    <div className="max-w-md mx-auto px-5 py-16">
      <h1 className="font-display text-3xl font-bold text-paper mb-2">Log in</h1>
      <p className="text-paper/50 text-sm mb-8">Access your donor or NGO dashboard.</p>

      <form onSubmit={handleSubmit} className="space-y-4">
        <Field label="Email">
          <input
            type="email" required value={email} onChange={(e) => setEmail(e.target.value)}
            className="w-full bg-char-800 border border-char-700 rounded-lg px-4 py-2.5 text-paper placeholder:text-paper/30 focus:border-marigold-500 outline-none transition-colors"
            placeholder="you@example.org"
          />
        </Field>
        <Field label="Password">
          <input
            type="password" required value={password} onChange={(e) => setPassword(e.target.value)}
            className="w-full bg-char-800 border border-char-700 rounded-lg px-4 py-2.5 text-paper placeholder:text-paper/30 focus:border-marigold-500 outline-none transition-colors"
            placeholder="••••••••"
          />
        </Field>
        <button
          type="submit" disabled={submitting}
          className="w-full bg-marigold-500 hover:bg-marigold-600 disabled:opacity-50 text-char-950 font-medium py-2.5 rounded-lg transition-colors"
        >
          {submitting ? "Logging in…" : "Log in"}
        </button>
      </form>

      <div className="mt-6 p-4 bg-char-800/60 border border-char-700 rounded-xl text-xs text-paper/50 space-y-2">
        <p className="font-medium text-paper/70">Demo accounts (password: password123)</p>
        <div className="flex flex-wrap gap-2">
          <button onClick={() => fillDemo("donor@zerowaste.org")} className="underline hover:text-marigold-400">donor@zerowaste.org</button>
          <button onClick={() => fillDemo("ngo@zerowaste.org")} className="underline hover:text-marigold-400">ngo@zerowaste.org</button>
          <button onClick={() => fillDemo("admin@zerowaste.org")} className="underline hover:text-marigold-400">admin@zerowaste.org</button>
        </div>
      </div>

      <p className="text-sm text-paper/50 mt-6 text-center">
        New here? <Link to="/register" className="text-marigold-400 hover:text-marigold-300">Create an account</Link>
      </p>
    </div>
  );
}

function Field({ label, children }) {
  return (
    <label className="block space-y-1.5">
      <span className="text-sm text-paper/70">{label}</span>
      {children}
    </label>
  );
}
