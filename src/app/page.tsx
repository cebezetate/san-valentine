"use client";

import { useState, useEffect, useRef, useCallback } from "react";

interface Heart {
  id: number;
  x: number;
  y: number;
  speed: number;
  size: number;
  amplitude: number;
  frequency: number;
  phase: number;
  hit: boolean;
  baseY: number;
}

interface Arrow {
  id: number;
  startX: number;
  startY: number;
  endX: number;
  endY: number;
  progress: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  size: number;
  color: string;
}

type GamePhase = "playing" | "message" | "thanks" | "crying";

export default function CupidGame() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [score, setScore] = useState(0);
  const [phase, setPhase] = useState<GamePhase>("playing");
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
  const [swapped, setSwapped] = useState(false);
  const [noCount, setNoCount] = useState(0);
  const heartsRef = useRef<Heart[]>([]);
  const arrowsRef = useRef<Arrow[]>([]);
  const particlesRef = useRef<Particle[]>([]);
  const scoreRef = useRef(0);
  const animFrameRef = useRef<number>(0);
  const nextHeartId = useRef(0);
  const nextArrowId = useRef(0);
  const cupidPos = useRef({ x: 0, y: 0 });
  const lastSpawn = useRef(0);
  const difficultyRef = useRef(1);

  const TARGET_SCORE = 3;
  const MAX_NO_COUNT = 3;

  const spawnHeart = useCallback((canvasW: number, canvasH: number): Heart => {
    const side = Math.random() > 0.5 ? "left" : "right";
    const difficulty = difficultyRef.current;
    const baseSpeed = 2.5 + Math.random() * 2.5;
    const yPos = 120 + Math.random() * (canvasH - 280);
    return {
      id: nextHeartId.current++,
      x: side === "left" ? -40 : canvasW + 40,
      y: yPos,
      baseY: yPos,
      speed: (side === "left" ? 1 : -1) * baseSpeed * difficulty,
      size: 24 + Math.random() * 14,
      amplitude: 30 + Math.random() * 50,
      frequency: 0.015 + Math.random() * 0.025,
      phase: Math.random() * Math.PI * 2,
      hit: false,
    };
  }, []);

  const spawnParticles = useCallback((x: number, y: number) => {
    const newParticles: Particle[] = [];
    for (let i = 0; i < 8; i++) {
      const angle = (Math.PI * 2 * i) / 8;
      newParticles.push({
        x,
        y,
        vx: Math.cos(angle) * (2 + Math.random() * 3),
        vy: Math.sin(angle) * (2 + Math.random() * 3),
        life: 1,
        size: 3 + Math.random() * 4,
        color: ["#ff6b9d", "#ff85a1", "#ffb3c6", "#ff4d6d"][
          Math.floor(Math.random() * 4)
        ],
      });
    }
    particlesRef.current = [...particlesRef.current, ...newParticles];
  }, []);

  // Draw heart shape
  const drawHeart = useCallback(
    (
      ctx: CanvasRenderingContext2D,
      x: number,
      y: number,
      size: number,
      hit: boolean
    ) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.beginPath();
      const s = size / 30;
      ctx.moveTo(0, 8 * s);
      ctx.bezierCurveTo(-2 * s, -6 * s, -18 * s, -10 * s, -18 * s, 0);
      ctx.bezierCurveTo(-18 * s, 14 * s, 0, 22 * s, 0, 30 * s);
      ctx.bezierCurveTo(0, 22 * s, 18 * s, 14 * s, 18 * s, 0);
      ctx.bezierCurveTo(18 * s, -10 * s, 2 * s, -6 * s, 0, 8 * s);
      ctx.closePath();

      if (hit) {
        ctx.fillStyle = "#ff69b4";
        ctx.globalAlpha = 0.6;
      } else {
        const gradient = ctx.createRadialGradient(
          0,
          10 * s,
          2,
          0,
          10 * s,
          20 * s
        );
        gradient.addColorStop(0, "#ff4d6d");
        gradient.addColorStop(1, "#c9184a");
        ctx.fillStyle = gradient;
      }
      ctx.fill();

      ctx.strokeStyle = hit ? "#ff85a1" : "#a4133c";
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Shine
      if (!hit) {
        ctx.beginPath();
        ctx.ellipse(-6 * s, -2 * s, 3 * s, 2 * s, -0.5, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(255,255,255,0.4)";
        ctx.fill();
      }
      ctx.restore();
    },
    []
  );

  // Draw crosshair (only on non-touch / desktop)
  const drawCrosshair = useCallback(
    (ctx: CanvasRenderingContext2D, x: number, y: number) => {
      ctx.save();
      ctx.strokeStyle = "#ff6b9d";
      ctx.lineWidth = 2;
      ctx.globalAlpha = 0.8;

      ctx.beginPath();
      ctx.arc(x, y, 20, 0, Math.PI * 2);
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(x, y, 5, 0, Math.PI * 2);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(x - 28, y);
      ctx.lineTo(x - 10, y);
      ctx.moveTo(x + 10, y);
      ctx.lineTo(x + 28, y);
      ctx.moveTo(x, y - 28);
      ctx.lineTo(x, y - 10);
      ctx.moveTo(x, y + 10);
      ctx.lineTo(x, y + 28);
      ctx.stroke();

      const hs = 0.25;
      ctx.translate(x, y - 3);
      ctx.beginPath();
      ctx.moveTo(0, 2 * hs * 10);
      ctx.bezierCurveTo(
        -0.5 * hs * 10,
        -1.5 * hs * 10,
        -4.5 * hs * 10,
        -2.5 * hs * 10,
        -4.5 * hs * 10,
        0
      );
      ctx.bezierCurveTo(
        -4.5 * hs * 10,
        3.5 * hs * 10,
        0,
        5.5 * hs * 10,
        0,
        7.5 * hs * 10
      );
      ctx.bezierCurveTo(
        0,
        5.5 * hs * 10,
        4.5 * hs * 10,
        3.5 * hs * 10,
        4.5 * hs * 10,
        0
      );
      ctx.bezierCurveTo(
        4.5 * hs * 10,
        -2.5 * hs * 10,
        0.5 * hs * 10,
        -1.5 * hs * 10,
        0,
        2 * hs * 10
      );
      ctx.fillStyle = "#ff6b9d";
      ctx.globalAlpha = 0.9;
      ctx.fill();

      ctx.restore();
    },
    []
  );

  // Draw arrow in flight
  const drawArrow = useCallback(
    (
      ctx: CanvasRenderingContext2D,
      sx: number,
      sy: number,
      ex: number,
      ey: number,
      progress: number
    ) => {
      const cx = sx + (ex - sx) * progress;
      const cy = sy + (ey - sy) * progress;
      const angle = Math.atan2(ey - sy, ex - sx);

      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(angle);

      ctx.beginPath();
      ctx.moveTo(-30, 0);
      ctx.lineTo(10, 0);
      ctx.strokeStyle = "#8B4513";
      ctx.lineWidth = 2.5;
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(18, 0);
      ctx.lineTo(8, -5);
      ctx.lineTo(10, 0);
      ctx.lineTo(8, 5);
      ctx.closePath();
      ctx.fillStyle = "#c9184a";
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(-28, 0);
      ctx.lineTo(-35, -6);
      ctx.lineTo(-25, -1);
      ctx.moveTo(-28, 0);
      ctx.lineTo(-35, 6);
      ctx.lineTo(-25, 1);
      ctx.strokeStyle = "#ff85a1";
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.restore();
    },
    []
  );

  // Draw cupid (light skin) with bow
  const drawCupidBow = useCallback(
    (
      ctx: CanvasRenderingContext2D,
      cx: number,
      cy: number,
      targetX: number,
      targetY: number
    ) => {
      const angle = Math.atan2(targetY - cy, targetX - cx);

      ctx.save();
      ctx.translate(cx, cy);

      // Light skin cupid emoji
      ctx.font = "50px serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("\uD83D\uDC7C\uD83C\uDFFB", 0, 0);

      // Bow
      ctx.rotate(angle + Math.PI / 2);
      ctx.beginPath();
      ctx.arc(25, 0, 28, -Math.PI * 0.7, Math.PI * 0.7);
      ctx.strokeStyle = "#8B4513";
      ctx.lineWidth = 3;
      ctx.stroke();

      // Bowstring
      ctx.beginPath();
      ctx.moveTo(
        25 + 28 * Math.cos(-Math.PI * 0.7),
        28 * Math.sin(-Math.PI * 0.7)
      );
      ctx.lineTo(
        25 + 28 * Math.cos(Math.PI * 0.7),
        28 * Math.sin(Math.PI * 0.7)
      );
      ctx.strokeStyle = "#d4a574";
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.restore();
    },
    []
  );

  // Draw background
  const drawBackground = useCallback(
    (ctx: CanvasRenderingContext2D, w: number, h: number, time: number) => {
      const gradient = ctx.createLinearGradient(0, 0, 0, h);
      gradient.addColorStop(0, "#1a0a2e");
      gradient.addColorStop(0.3, "#2d1b4e");
      gradient.addColorStop(0.6, "#4a1942");
      gradient.addColorStop(1, "#1a0a2e");
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, w, h);

      ctx.fillStyle = "rgba(255,255,255,0.6)";
      for (let i = 0; i < 60; i++) {
        const sx = (i * 137.5) % w;
        const sy = (i * 97.3) % (h * 0.6);
        const twinkle = Math.sin(time * 0.003 + i) * 0.5 + 0.5;
        ctx.globalAlpha = 0.3 + twinkle * 0.7;
        ctx.beginPath();
        ctx.arc(sx, sy, 1 + twinkle, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      for (let i = 0; i < 15; i++) {
        const px = ((i * 200 + time * 0.3) % (w + 100)) - 50;
        const py = (i * 150 + Math.sin(time * 0.002 + i) * 30) % h;
        ctx.fillStyle = "rgba(255,105,180,0.15)";
        ctx.beginPath();
        ctx.arc(px, py, 2 + Math.sin(time * 0.004 + i) * 1, 0, Math.PI * 2);
        ctx.fill();
      }
    },
    []
  );

  // Game loop
  useEffect(() => {
    if (phase !== "playing") return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
      cupidPos.current = { x: canvas.width / 2, y: canvas.height - 60 };
    };
    resize();
    window.addEventListener("resize", resize);

    const isTouchDevice =
      "ontouchstart" in window || navigator.maxTouchPoints > 0;
    const spawnInterval = isTouchDevice ? 1400 : 1600;

    const loop = (time: number) => {
      const w = canvas.width;
      const h = canvas.height;

      // Increase difficulty over time
      difficultyRef.current = 1 + scoreRef.current * 0.15;

      // Spawn hearts more frequently
      if (time - lastSpawn.current > spawnInterval / difficultyRef.current) {
        const newHeart = spawnHeart(w, h);
        heartsRef.current = [...heartsRef.current, newHeart];
        lastSpawn.current = time;
      }

      // Update hearts with wave motion
      heartsRef.current = heartsRef.current
        .map((heart) => {
          if (heart.hit) return heart;
          return {
            ...heart,
            x: heart.x + heart.speed,
            y:
              heart.baseY +
              Math.sin(time * heart.frequency + heart.phase) *
                heart.amplitude,
          };
        })
        .filter((heart) => {
          if (heart.hit) return true;
          return heart.x > -60 && heart.x < w + 60;
        });

      // Remove old hit hearts
      heartsRef.current = heartsRef.current.filter(
        (h) => !h.hit || Math.random() > 0.02
      );

      // Update arrows
      arrowsRef.current = arrowsRef.current
        .map((arrow) => ({
          ...arrow,
          progress: arrow.progress + 0.07,
        }))
        .filter((arrow) => arrow.progress < 1.1);

      // Update particles
      particlesRef.current = particlesRef.current
        .map((p) => ({
          ...p,
          x: p.x + p.vx,
          y: p.y + p.vy,
          vy: p.vy + 0.1,
          life: p.life - 0.025,
        }))
        .filter((p) => p.life > 0);

      // Check collisions
      arrowsRef.current.forEach((arrow) => {
        if (arrow.progress >= 1.1) return;
        const ax =
          arrow.startX + (arrow.endX - arrow.startX) * arrow.progress;
        const ay =
          arrow.startY + (arrow.endY - arrow.startY) * arrow.progress;

        heartsRef.current.forEach((heart) => {
          if (heart.hit) return;
          const dx = ax - heart.x;
          const dy = ay - (heart.y + heart.size * 0.4);
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < heart.size * 1.2) {
            heart.hit = true;
            scoreRef.current += 1;
            setScore(scoreRef.current);
            spawnParticles(heart.x, heart.y);
            if (scoreRef.current >= TARGET_SCORE) {
              setTimeout(() => setPhase("message"), 600);
            }
          }
        });
      });

      // Draw
      drawBackground(ctx, w, h, time);

      // Score UI - bigger for mobile
      const scoreSize = isTouchDevice ? 28 : 22;
      ctx.fillStyle = "#ff6b9d";
      ctx.font = `bold ${scoreSize}px sans-serif`;
      ctx.textAlign = "left";
      ctx.fillText(`${scoreRef.current} / ${TARGET_SCORE}`, 20, 45);

      const heartIconSize = isTouchDevice ? 30 : 24;
      for (let i = 0; i < TARGET_SCORE; i++) {
        const filled = i < scoreRef.current;
        ctx.font = `${heartIconSize}px serif`;
        ctx.fillText(
          filled ? "\u2764\uFE0F" : "\u{1F90D}",
          80 + i * (heartIconSize + 10),
          47
        );
      }

      // Instructions - lowered so hearts don't cover it
      ctx.fillStyle = "rgba(255,255,255,0.45)";
      ctx.font = `${isTouchDevice ? 15 : 14}px sans-serif`;
      ctx.textAlign = "center";
      ctx.fillText(
        isTouchDevice
          ? "Toca los corazones para dispararles"
          : "Haz clic para disparar flechas de amor",
        w / 2,
        75
      );

      // Hearts
      heartsRef.current.forEach((heart) => {
        drawHeart(ctx, heart.x, heart.y, heart.size, heart.hit);
      });

      // Particles
      particlesRef.current.forEach((p) => {
        ctx.save();
        ctx.globalAlpha = p.life;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * p.life, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });

      // Arrows
      arrowsRef.current.forEach((arrow) => {
        drawArrow(
          ctx,
          arrow.startX,
          arrow.startY,
          arrow.endX,
          arrow.endY,
          arrow.progress
        );
      });

      // Cupid
      const cp = cupidPos.current;
      const mp = mousePos;
      drawCupidBow(ctx, cp.x, cp.y, mp.x, mp.y);

      // Crosshair only on desktop
      if (!isTouchDevice) {
        drawCrosshair(ctx, mp.x, mp.y);
      }

      animFrameRef.current = requestAnimationFrame(loop);
    };

    animFrameRef.current = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(animFrameRef.current);
      window.removeEventListener("resize", resize);
    };
  }, [
    phase,
    mousePos,
    spawnHeart,
    spawnParticles,
    drawBackground,
    drawHeart,
    drawArrow,
    drawCupidBow,
    drawCrosshair,
  ]);

  // Mouse events
  useEffect(() => {
    const handleMove = (e: MouseEvent) => {
      setMousePos({ x: e.clientX, y: e.clientY });
    };

    const handleClick = (e: MouseEvent) => {
      if (phase !== "playing") return;
      const cp = cupidPos.current;
      const newArrow: Arrow = {
        id: nextArrowId.current++,
        startX: cp.x,
        startY: cp.y,
        endX: e.clientX,
        endY: e.clientY,
        progress: 0,
      };
      arrowsRef.current = [...arrowsRef.current, newArrow];
    };

    window.addEventListener("mousemove", handleMove);
    window.addEventListener("click", handleClick);
    return () => {
      window.removeEventListener("mousemove", handleMove);
      window.removeEventListener("click", handleClick);
    };
  }, [phase]);

  // Touch events for mobile
  useEffect(() => {
    const handleTouch = (e: TouchEvent) => {
      if (phase !== "playing") return;
      e.preventDefault();
      const touch = e.touches[0];
      if (!touch) return;
      setMousePos({ x: touch.clientX, y: touch.clientY });
    };

    const handleTouchEnd = (e: TouchEvent) => {
      if (phase !== "playing") return;
      e.preventDefault();
      const touch = e.changedTouches[0];
      if (!touch) return;
      const cp = cupidPos.current;
      const newArrow: Arrow = {
        id: nextArrowId.current++,
        startX: cp.x,
        startY: cp.y,
        endX: touch.clientX,
        endY: touch.clientY,
        progress: 0,
      };
      arrowsRef.current = [...arrowsRef.current, newArrow];
    };

    window.addEventListener("touchmove", handleTouch, { passive: false });
    window.addEventListener("touchend", handleTouchEnd, { passive: false });
    return () => {
      window.removeEventListener("touchmove", handleTouch);
      window.removeEventListener("touchend", handleTouchEnd);
    };
  }, [phase]);

  const handleYes = () => {
    setPhase("thanks");
  };

  const handleNo = () => {
    const newNoCount = noCount + 1;
    setNoCount(newNoCount);
    if (newNoCount >= MAX_NO_COUNT) {
      setPhase("crying");
    } else {
      setSwapped((prev) => !prev);
    }
  };

  // Crying cupid phase
  if (phase === "crying") {
    return (
      <div
        className="fixed inset-0 flex items-center justify-center px-6"
        style={{
          background:
            "linear-gradient(135deg, #1a0a2e 0%, #4a1942 50%, #1a0a2e 100%)",
        }}
      >
        <div className="relative z-10 text-center animate-popup-cry">
          <div className="text-[100px] md:text-[140px] mb-4 animate-shake">
            &#128557;
          </div>
          <h1
            className="text-3xl md:text-5xl font-bold mb-4"
            style={{
              color: "#ff85a1",
              textShadow:
                "0 0 20px rgba(255,107,157,0.6)",
            }}
          >
            Cupido est&aacute; llorando...
          </h1>
          <p className="text-pink-200/70 text-lg md:text-xl mb-8 max-w-sm mx-auto">
            &iquest;De verdad le vas a romper el coraz&oacute;n? Dale otra oportunidad...
          </p>
          <button
            onClick={() => {
              setNoCount(0);
              setSwapped(false);
              setPhase("message");
            }}
            className="px-10 py-4 rounded-full text-xl font-bold transition-all duration-200 cursor-pointer active:scale-95"
            style={{
              background: "linear-gradient(135deg, #ff6b9d, #c9184a)",
              color: "white",
              boxShadow: "0 4px 30px rgba(255,107,157,0.5)",
            }}
          >
            Est&aacute; bien, volver a intentar &#128152;
          </button>
        </div>

        <style jsx>{`
          @keyframes popup-cry {
            0% {
              transform: scale(0);
              opacity: 0;
            }
            50% {
              transform: scale(1.05);
            }
            100% {
              transform: scale(1);
              opacity: 1;
            }
          }
          .animate-popup-cry {
            animation: popup-cry 0.6s ease-out forwards;
          }
          @keyframes shake {
            0%,
            100% {
              transform: translateX(0) rotate(0deg);
            }
            20% {
              transform: translateX(-8px) rotate(-5deg);
            }
            40% {
              transform: translateX(8px) rotate(5deg);
            }
            60% {
              transform: translateX(-6px) rotate(-3deg);
            }
            80% {
              transform: translateX(6px) rotate(3deg);
            }
          }
          .animate-shake {
            animation: shake 0.8s ease-in-out infinite;
          }
        `}</style>
      </div>
    );
  }

  // Message phase - Valentine's question
  if (phase === "message") {
    return (
      <div
        className="fixed inset-0 flex items-center justify-center px-4"
        style={{
          background:
            "linear-gradient(135deg, #1a0a2e 0%, #4a1942 50%, #1a0a2e 100%)",
        }}
      >
        {/* Floating hearts background */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          {Array.from({ length: 20 }).map((_, i) => (
            <div
              key={i}
              className="absolute animate-float-heart text-2xl md:text-4xl"
              style={{
                left: `${(i * 5) % 100}%`,
                top: `${(i * 7) % 100}%`,
                animationDelay: `${i * 0.5}s`,
                animationDuration: `${3 + (i % 4)}s`,
                opacity: 0.2,
              }}
            >
              &#10084;&#65039;
            </div>
          ))}
        </div>

        <div
          className="relative z-10 text-center p-6 md:p-12 rounded-3xl mx-2 max-w-lg w-full animate-popup"
          style={{
            background: "rgba(255,255,255,0.08)",
            backdropFilter: "blur(20px)",
            border: "1px solid rgba(255,107,157,0.3)",
            boxShadow:
              "0 0 60px rgba(255,107,157,0.2), inset 0 0 60px rgba(255,107,157,0.05)",
          }}
        >
          <div className="text-6xl md:text-8xl mb-4 animate-bounce-slow">
            &#128152;
          </div>
          <h1
            className="text-2xl md:text-4xl font-bold mb-3 leading-tight"
            style={{
              background:
                "linear-gradient(to right, #ff6b9d, #ff85a1, #ffb3c6)",
              WebkitBackgroundClip: "text",
              WebkitTextFillColor: "transparent",
            }}
          >
            &iquest;Y si dejamos las peleas, arreglamos todo y eres mi
            Valentine?
          </h1>
          <p className="text-pink-200/70 mb-8 text-base md:text-lg">
            Cupido ha hablado... ahora te toca a ti &#128140;
          </p>

          <div className="flex justify-center gap-5">
            {swapped ? (
              <>
                <button
                  onClick={handleNo}
                  className="min-w-[130px] px-8 py-4 rounded-full text-xl md:text-2xl font-bold transition-all duration-200 cursor-pointer active:scale-95"
                  style={{
                    background:
                      "linear-gradient(135deg, #ff6b9d, #c9184a)",
                    color: "white",
                    boxShadow:
                      "0 4px 25px rgba(255,107,157,0.5)",
                  }}
                >
                  No &#128148;
                </button>
                <button
                  onClick={handleYes}
                  className="min-w-[130px] px-8 py-4 rounded-full text-xl md:text-2xl font-bold transition-all duration-200 cursor-pointer active:scale-95"
                  style={{
                    background: "rgba(255,255,255,0.12)",
                    color: "#ff85a1",
                    border: "2px solid rgba(255,107,157,0.4)",
                  }}
                >
                  S&iacute; &#10084;&#65039;
                </button>
              </>
            ) : (
              <>
                <button
                  onClick={handleYes}
                  className="min-w-[130px] px-8 py-4 rounded-full text-xl md:text-2xl font-bold transition-all duration-200 cursor-pointer active:scale-95"
                  style={{
                    background:
                      "linear-gradient(135deg, #ff6b9d, #c9184a)",
                    color: "white",
                    boxShadow:
                      "0 4px 25px rgba(255,107,157,0.5)",
                  }}
                >
                  S&iacute; &#10084;&#65039;
                </button>
                <button
                  onClick={handleNo}
                  className="min-w-[130px] px-8 py-4 rounded-full text-xl md:text-2xl font-bold transition-all duration-200 cursor-pointer active:scale-95"
                  style={{
                    background: "rgba(255,255,255,0.12)",
                    color: "#ff85a1",
                    border: "2px solid rgba(255,107,157,0.4)",
                  }}
                >
                  No &#128148;
                </button>
              </>
            )}
          </div>

          {noCount > 0 && noCount < MAX_NO_COUNT && (
            <p className="text-pink-300/50 text-sm mt-4 animate-fade-in">
              {noCount === 1
                ? "Hmm... \u00BFest\u00E1s segura? \uD83E\uDD14"
                : "Cupido se est\u00E1 poniendo triste... \uD83D\uDE22"}
            </p>
          )}
        </div>

        <style jsx>{`
          @keyframes float-heart {
            0%,
            100% {
              transform: translateY(0) rotate(0deg);
            }
            25% {
              transform: translateY(-20px) rotate(5deg);
            }
            50% {
              transform: translateY(-10px) rotate(-3deg);
            }
            75% {
              transform: translateY(-25px) rotate(4deg);
            }
          }
          .animate-float-heart {
            animation: float-heart 4s ease-in-out infinite;
          }
          @keyframes popup {
            0% {
              transform: scale(0.5);
              opacity: 0;
            }
            60% {
              transform: scale(1.05);
            }
            100% {
              transform: scale(1);
              opacity: 1;
            }
          }
          .animate-popup {
            animation: popup 0.6s ease-out forwards;
          }
          @keyframes bounce-slow {
            0%,
            100% {
              transform: translateY(0);
            }
            50% {
              transform: translateY(-10px);
            }
          }
          .animate-bounce-slow {
            animation: bounce-slow 2s ease-in-out infinite;
          }
          @keyframes fade-in {
            from {
              opacity: 0;
              transform: translateY(5px);
            }
            to {
              opacity: 1;
              transform: translateY(0);
            }
          }
          .animate-fade-in {
            animation: fade-in 0.4s ease-out forwards;
          }
        `}</style>
      </div>
    );
  }

  // Thanks phase
  if (phase === "thanks") {
    return (
      <div
        className="fixed inset-0 flex items-center justify-center px-6"
        style={{
          background:
            "linear-gradient(135deg, #1a0a2e 0%, #4a1942 50%, #1a0a2e 100%)",
        }}
      >
        {/* Confetti hearts */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          {Array.from({ length: 30 }).map((_, i) => (
            <div
              key={i}
              className="absolute animate-confetti text-xl md:text-3xl"
              style={{
                left: `${(i * 3.3) % 100}%`,
                animationDelay: `${i * 0.15}s`,
                animationDuration: `${2 + (i % 3)}s`,
              }}
            >
              {i % 3 === 0
                ? "\u2764\uFE0F"
                : i % 3 === 1
                  ? "\uD83D\uDC95"
                  : "\u2728"}
            </div>
          ))}
        </div>

        <div className="relative z-10 text-center animate-popup-thanks px-4">
          <div className="text-7xl md:text-9xl mb-6">&#128151;</div>
          <h1
            className="text-4xl md:text-6xl font-bold mb-4"
            style={{
              color: "#fff",
              textShadow:
                "0 0 20px rgba(255,107,157,0.8), 0 0 40px rgba(255,107,157,0.4)",
            }}
          >
            &iexcl;Gracias! &#10084;&#65039;
          </h1>
          <p className="text-xl md:text-2xl text-pink-200 mb-6 font-light leading-relaxed max-w-md mx-auto">
            Te quiero con todo mi coraz&oacute;n. Que mi temperamento y que a
            veces sea muy amargado e inexpresivo nunca defina todo lo que siento
            por ti &#128152;
          </p>
          <p className="text-pink-300/80 text-lg">
            Celebremos juntos San Valent&iacute;n &#127801;
          </p>
        </div>

        <style jsx>{`
          @keyframes confetti {
            0% {
              transform: translateY(-20px) rotate(0deg);
              opacity: 1;
            }
            100% {
              transform: translateY(100vh) rotate(720deg);
              opacity: 0;
            }
          }
          .animate-confetti {
            animation: confetti 3s ease-in infinite;
          }
          @keyframes popup-thanks {
            0% {
              transform: scale(0);
              opacity: 0;
            }
            50% {
              transform: scale(1.1);
            }
            100% {
              transform: scale(1);
              opacity: 1;
            }
          }
          .animate-popup-thanks {
            animation: popup-thanks 0.8s ease-out forwards;
          }
        `}</style>
      </div>
    );
  }

  // Playing phase
  return <canvas ref={canvasRef} className="fixed inset-0 w-full h-full" />;
}
