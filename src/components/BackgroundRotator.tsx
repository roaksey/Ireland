import { useEffect, useRef, useState } from "react";

type Source = string;

type Props = {
  type: "image" | "video";
  sources: Source[];
  intervalMs?: number;
  className?: string;
};

export default function BackgroundRotator({
  type,
  sources,
  intervalMs = 8000,
  className = "",
}: Props) {
  const [i, setI] = useState(0);
  const timer = useRef<number | null>(null);
  const videoRefs = useRef<(HTMLVideoElement | null)[]>([]);

  useEffect(() => {
    if (type === "image") {
      sources.forEach((src) => {
        const img = new Image();
        img.src = src;
      });
    }
  }, [type, sources]);

  useEffect(() => {
    const stop = () => {
      if (timer.current) {
        clearInterval(timer.current);
        timer.current = null;
      }
    };
    const play = () => {
      stop();
      timer.current = window.setInterval(() => {
        setI((prev) => (prev + 1) % sources.length);
      }, intervalMs);
    };

    play();
    const onVis = () => (document.hidden ? stop() : play());
    document.addEventListener("visibilitychange", onVis);

    return () => {
      document.removeEventListener("visibilitychange", onVis);
      stop();
    };
  }, [intervalMs, sources.length]);

  return (
    <section className={`bg-rotator ${className}`} aria-hidden="true">
      {sources.map((src, idx) => {
        const active = i === idx ? "active" : "";
        return (
          <div key={`${type}-${src}-${idx}`} className={`bg-slide ${active}`}>
            <div className="bg-media">
              {type === "image" ? (
                <img src={src} alt="" />
              ) : (
                <video
                  ref={(el) => {
                    videoRefs.current[idx] = el;
                    if (el) el.playbackRate = 0.3;
                  }}
                  autoPlay
                  muted
                  loop
                  playsInline
                  src={src}
                />
              )}
            </div>
          </div>
        );
      })}
    </section>
  );
}
