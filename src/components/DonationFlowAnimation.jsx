import { useEffect, useRef, useState } from "react";
import { Gift, HeartHandshake } from "lucide-react";

// The path a donation travels: donor -> ZeroWaste system -> NGO claim.
// Draws itself in when scrolled into view and fades out smoothly when
// scrolled past. Replays every time it re-enters the viewport.

const PATH_D = "M120 40 C 20 95, 220 165, 120 195 S 20 295, 120 360";

const STEPS = [
  { id: "donor", cx: 120, cy: 40, label: "Donor gives surplus food", icon: Gift },
  { id: "system", cx: 120, cy: 195, label: "ZeroWaste tracks it live", icon: null },
  { id: "claimed", cx: 120, cy: 360, label: "NGO claims it in time", icon: HeartHandshake },
];

export default function DonationFlowAnimation() {
  const wrapperRef = useRef(null);
  const guidePathRef = useRef(null);
  const [inView, setInView] = useState(false);
  const [playKey, setPlayKey] = useState(0);
  const [pathLength, setPathLength] = useState(0);

  // Measure against the always-rendered guide path, not the conditional
  // animated one (measuring the conditional path is a chicken-and-egg bug:
  // it only renders once pathLength > 0, so it never gets measured).
  useEffect(() => {
    if (guidePathRef.current) setPathLength(guidePathRef.current.getTotalLength());
  }, []);

  useEffect(() => {
    const el = wrapperRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setInView(true);
          setPlayKey((k) => k + 1);
        } else {
          setInView(false);
        }
      },
      { threshold: 0.35 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={wrapperRef}
      className={`hidden lg:flex items-center justify-center transition-opacity duration-700 ease-out ${
        inView ? "opacity-100" : "opacity-0"
      }`}
    >
      <svg viewBox="0 0 420 400" className="w-full max-w-md" aria-hidden="true">
        {/* Faint static guide line — also used to measure path length */}
        <path ref={guidePathRef} d={PATH_D} fill="none" stroke="#283D33" strokeWidth="2" />

        {/* Animated draw-in line, remounted (via key) each time it re-enters view */}
        {pathLength > 0 && (
          <path
            key={`line-${playKey}`}
            d={PATH_D}
            fill="none"
            stroke="#E8893A"
            strokeWidth="2.5"
            strokeLinecap="round"
            style={{
              strokeDasharray: pathLength,
              strokeDashoffset: pathLength,
              animation: inView ? "flow-draw 2.2s cubic-bezier(0.4,0,0.2,1) forwards" : "none",
            }}
          />
        )}

        {/* Glowing dot travelling the same path */}
        {pathLength > 0 && (
          <circle
            key={`dot-${playKey}`}
            r="5"
            fill="#F0A050"
            style={{
              offsetPath: `path("${PATH_D}")`,
              offsetRotate: "0deg",
              animation: inView ? "flow-dot-move 2.2s cubic-bezier(0.4,0,0.2,1) forwards" : "none",
            }}
          />
        )}

        {STEPS.map((step, i) => (
          <g
            key={`${step.id}-${playKey}`}
            style={{
              opacity: inView ? undefined : 0,
              animation: inView ? `flow-node-in 0.5s ease-out ${0.35 + i * 0.85}s both` : "none",
            }}
          >
            <circle cx={step.cx} cy={step.cy} r="26" fill="#1C2D26" stroke="#5C7A5E" strokeWidth="1.5" />
            <circle cx={step.cx} cy={step.cy} r="26" fill="none" stroke="#E8893A" strokeOpacity="0.25" strokeWidth="1" />
            {step.icon ? (
              <foreignObject x={step.cx - 12} y={step.cy - 12} width="24" height="24">
                <div
                  xmlns="http://www.w3.org/1999/xhtml"
                  style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center" }}
                >
                  <step.icon size={18} color="#F0A050" strokeWidth={1.75} />
                </div>
              </foreignObject>
            ) : (
              <text x={step.cx} y={step.cy} textAnchor="middle" dominantBaseline="central" style={{ fontSize: "20px" }}>
                &#9851;&#65039;
              </text>
            )}
            <text
              x={step.cx + 40}
              y={step.cy}
              dominantBaseline="middle"
              className="fill-paper"
              style={{ fontSize: "13px", fontFamily: "'Plus Jakarta Sans', sans-serif" }}
            >
              {step.label}
            </text>
          </g>
        ))}
      </svg>
    </div>
  );
}
