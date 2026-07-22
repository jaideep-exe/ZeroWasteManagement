import { Link } from "react-router-dom";

export default function NotFound() {
  return (
    <div className="max-w-md mx-auto px-5 py-24 text-center">
      <p className="text-6xl mb-4">🍽️</p>
      <h1 className="font-display text-2xl font-bold text-paper mb-2">Nothing here</h1>
      <p className="text-paper/50 text-sm mb-6">This page doesn't exist — but there's real food waiting on the browse page.</p>
      <Link to="/browse" className="inline-block bg-marigold-500 hover:bg-marigold-600 text-char-950 font-medium px-5 py-2.5 rounded-lg transition-colors">
        Browse available food
      </Link>
    </div>
  );
}
