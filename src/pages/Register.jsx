import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import { useToast } from "../context/ToastContext.jsx";

export default function Register() {
  const [form, setForm] = useState({ name: "", email: "", password: "", role: "DONOR", organizationName: "" });
  const [submitting, setSubmitting] = useState(false);
  const { register } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const update = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const user = await register(form);
      toast.success(`Account created. Welcome, ${user.organizationName || user.name}.`);
      navigate("/browse");
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-5 py-16">
      <h1 className="font-display text-3xl font-bold text-paper mb-2">Create an account</h1>
      <p className="text-paper/50 text-sm mb-8">Join as a donor with surplus food, or an NGO ready to rescue it.</p>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <RoleCard role="DONOR" current={form.role} onSelect={(r) => setForm((f) => ({ ...f, role: r }))} title="I'm a Donor" desc="Restaurant, hotel, store" />
          <RoleCard role="NGO" current={form.role} onSelect={(r) => setForm((f) => ({ ...f, role: r }))} title="I'm an NGO" desc="Rescue & redistribute" />
        </div>

        <Field label="Your name">
          <input required value={form.name} onChange={update("name")}
            className="w-full bg-char-800 border border-char-700 rounded-lg px-4 py-2.5 text-paper placeholder:text-paper/30 focus:border-marigold-500 outline-none transition-colors"
            placeholder="Jane Doe" />
        </Field>
        <Field label="Organization name (optional)">
          <input value={form.organizationName} onChange={update("organizationName")}
            className="w-full bg-char-800 border border-char-700 rounded-lg px-4 py-2.5 text-paper placeholder:text-paper/30 focus:border-marigold-500 outline-none transition-colors"
            placeholder="Taj Ganges Hotel" />
        </Field>
        <Field label="Email">
          <input type="email" required value={form.email} onChange={update("email")}
            className="w-full bg-char-800 border border-char-700 rounded-lg px-4 py-2.5 text-paper placeholder:text-paper/30 focus:border-marigold-500 outline-none transition-colors"
            placeholder="you@example.org" />
        </Field>
        <Field label="Password">
          <input type="password" required minLength={6} value={form.password} onChange={update("password")}
            className="w-full bg-char-800 border border-char-700 rounded-lg px-4 py-2.5 text-paper placeholder:text-paper/30 focus:border-marigold-500 outline-none transition-colors"
            placeholder="At least 6 characters" />
        </Field>

        <button type="submit" disabled={submitting}
          className="w-full bg-marigold-500 hover:bg-marigold-600 disabled:opacity-50 text-char-950 font-medium py-2.5 rounded-lg transition-colors">
          {submitting ? "Creating account…" : "Create account"}
        </button>
      </form>

      <p className="text-sm text-paper/50 mt-6 text-center">
        Already have an account? <Link to="/login" className="text-marigold-400 hover:text-marigold-300">Log in</Link>
      </p>
    </div>
  );
}

function RoleCard({ role, current, onSelect, title, desc }) {
  const active = current === role;
  return (
    <button type="button" onClick={() => onSelect(role)}
      className={`text-left p-4 rounded-xl border transition-colors ${active ? "border-marigold-500 bg-marigold-500/10" : "border-char-700 bg-char-800/60 hover:border-char-600"}`}>
      <p className={`font-medium text-sm ${active ? "text-marigold-400" : "text-paper"}`}>{title}</p>
      <p className="text-xs text-paper/50 mt-0.5">{desc}</p>
    </button>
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
