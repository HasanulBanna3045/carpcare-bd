"use client";

import { useEffect, useRef, useState } from "react";

interface Pellet {
  id: number;
  x: number;
  y: number;
  radius: number;
  floatOffset: number;
  age: number;
  sinkY: number; // target surface Y
  currentY: number;
  alpha: number;
  ripples: Array<{ radius: number; maxRadius: number; alpha: number }>;
}

interface Bubble {
  x: number;
  y: number;
  radius: number;
  speedY: number;
  alpha: number;
}

interface FishObj {
  id: number;
  name: string;
  x: number;
  y: number;
  angle: number; // in radians
  speed: number;
  baseSpeed: number;
  size: number;
  tailPhase: number;
  tailSpeed: number;
  colorBody: string;
  colorBelly: string;
  colorFin: string;
  colorPattern?: string;
  speciesType: "gold" | "silver" | "rohu" | "koi" | "tilapia";
  targetX: number;
  targetY: number;
  targetPelletId: number | null;
  eatingTimer: number; // mouth open when > 0
}

export default function FishPondFeedingAnimation({
  className = "",
  compact = false,
}: {
  className?: string;
  compact?: boolean;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [fedCount, setFedCount] = useState(0);
  const [lastFeedMsg, setLastFeedMsg] = useState("মাছ খাবার খুঁজছে ও সাঁতার কাটছে...");

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animId: number;
    let width = 0;
    let height = 0;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    function resize() {
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      width = rect.width;
      height = rect.height;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
    }
    resize();
    window.addEventListener("resize", resize);

    // Initial fishes
    const fishes: FishObj[] = [
      {
        id: 1,
        name: "সোনালী কার্প",
        x: width * 0.25,
        y: height * 0.35,
        angle: 0.4,
        speed: 1.5,
        baseSpeed: 1.5,
        size: compact ? 34 : 44,
        tailPhase: 0,
        tailSpeed: 0.18,
        colorBody: "#f59e0b", // bright golden orange
        colorBelly: "#fef3c7",
        colorFin: "#ea580c",
        speciesType: "gold",
        targetX: width * 0.5,
        targetY: height * 0.5,
        targetPelletId: null,
        eatingTimer: 0,
      },
      {
        id: 2,
        name: "সিলভার কার্প",
        x: width * 0.75,
        y: height * 0.6,
        angle: -2.2,
        speed: 1.6,
        baseSpeed: 1.6,
        size: compact ? 32 : 40,
        tailPhase: 1.5,
        tailSpeed: 0.19,
        colorBody: "#e2e8f0", // pearl silver white
        colorBelly: "#ffffff",
        colorFin: "#94a3b8",
        speciesType: "silver",
        targetX: width * 0.4,
        targetY: height * 0.4,
        targetPelletId: null,
        eatingTimer: 0,
      },
      {
        id: 3,
        name: "রুই কার্প",
        x: width * 0.5,
        y: height * 0.75,
        angle: -1.2,
        speed: 1.4,
        baseSpeed: 1.4,
        size: compact ? 36 : 46,
        tailPhase: 3.1,
        tailSpeed: 0.16,
        colorBody: "#475569", // olive-grey rohu
        colorBelly: "#f8fafc",
        colorFin: "#ef4444", // reddish fins
        speciesType: "rohu",
        targetX: width * 0.3,
        targetY: height * 0.3,
        targetPelletId: null,
        eatingTimer: 0,
      },
      {
        id: 4,
        name: "কই / কোই কার্প",
        x: width * 0.2,
        y: height * 0.65,
        angle: 1.1,
        speed: 1.7,
        baseSpeed: 1.7,
        size: compact ? 30 : 38,
        tailPhase: 4.5,
        tailSpeed: 0.2,
        colorBody: "#fb923c",
        colorBelly: "#fff7ed",
        colorFin: "#c2410c",
        colorPattern: "#1e293b",
        speciesType: "koi",
        targetX: width * 0.6,
        targetY: height * 0.6,
        targetPelletId: null,
        eatingTimer: 0,
      },
      {
        id: 5,
        name: "তেলাপিয়া",
        x: width * 0.8,
        y: height * 0.3,
        angle: 2.8,
        speed: 1.5,
        baseSpeed: 1.5,
        size: compact ? 28 : 36,
        tailPhase: 2.0,
        tailSpeed: 0.21,
        colorBody: "#64748b",
        colorBelly: "#f1f5f9",
        colorFin: "#0284c7",
        speciesType: "tilapia",
        targetX: width * 0.5,
        targetY: height * 0.7,
        targetPelletId: null,
        eatingTimer: 0,
      },
    ];

    let pellets: Pellet[] = [];
    let bubbles: Bubble[] = [];
    let pelletIdCounter = 1;
    let eatenTotal = 0;

    // Function to add feed pellets
    function addPellets(x: number, y: number, count = 2) {
      for (let i = 0; i < count; i++) {
        const jitterX = x + (Math.random() - 0.5) * 36;
        const jitterY = y + (Math.random() - 0.5) * 30;
        const boundedX = Math.max(30, Math.min(width - 30, jitterX));
        const boundedY = Math.max(30, Math.min(height - 30, jitterY));

        pellets.push({
          id: pelletIdCounter++,
          x: boundedX,
          y: boundedY,
          radius: 3.5 + Math.random() * 1.5,
          floatOffset: Math.random() * Math.PI * 2,
          age: 0,
          currentY: boundedY - 25,
          sinkY: boundedY,
          alpha: 1,
          ripples: [{ radius: 2, maxRadius: 28, alpha: 0.9 }],
        });
      }
      setLastFeedMsg("খাবার দেওয়া হয়েছে! মাছ দ্রুত এগিয়ে আসছে...");
    }

    // Drop initial pellets
    setTimeout(() => {
      if (width > 0 && height > 0) {
        addPellets(width * 0.45, height * 0.4, 2);
        addPellets(width * 0.6, height * 0.55, 2);
      }
    }, 400);

    // Periodic auto feeding to always keep fish engaged and showing feeding interest
    let autoFeedTimer = 0;

    function render(time: number) {
      if (!ctx || width === 0 || height === 0) {
        animId = requestAnimationFrame(render);
        return;
      }

      ctx.save();
      ctx.scale(dpr, dpr);

      // Periodic auto feeding drops 2 pellets every 2 seconds
      autoFeedTimer++;
      if (autoFeedTimer > 110 && pellets.length < 7) {
        autoFeedTimer = 0;
        const fx = width * 0.2 + Math.random() * (width * 0.6);
        const fy = height * 0.25 + Math.random() * (height * 0.5);
        addPellets(fx, fy, 2);
      }

      // Clear canvas with soft transparent clear
      ctx.clearRect(0, 0, width, height);

      // --- Draw Soft Water Pond Portal Background ---
      const pondRadiusX = width * 0.48;
      const pondRadiusY = height * 0.47;
      const centerX = width / 2;
      const centerY = height / 2;

      // Outer soft glow
      const pondGrad = ctx.createRadialGradient(
        centerX,
        centerY - 20,
        10,
        centerX,
        centerY,
        Math.max(pondRadiusX, pondRadiusY)
      );
      pondGrad.addColorStop(0, "rgba(224, 247, 237, 0.85)"); // soft aqua
      pondGrad.addColorStop(0.55, "rgba(207, 240, 226, 0.72)");
      pondGrad.addColorStop(0.85, "rgba(182, 228, 212, 0.6)");
      pondGrad.addColorStop(1, "rgba(164, 218, 200, 0.15)");

      ctx.save();
      ctx.beginPath();
      ctx.ellipse(centerX, centerY, pondRadiusX, pondRadiusY, 0, 0, Math.PI * 2);
      ctx.fillStyle = pondGrad;
      ctx.fill();

      // Gentle pond edge rim
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = "rgba(46, 139, 87, 0.28)";
      ctx.stroke();

      // Ambient water light rays / gentle water refractions
      const waveShift = time * 0.0012;
      ctx.lineWidth = 1.5;
      for (let w = 0; w < 3; w++) {
        ctx.beginPath();
        const rx = pondRadiusX * (0.35 + w * 0.22);
        const ry = pondRadiusY * (0.35 + w * 0.22);
        ctx.ellipse(
          centerX + Math.sin(waveShift + w) * 8,
          centerY + Math.cos(waveShift + w) * 5,
          rx,
          ry,
          0.05 * Math.sin(waveShift),
          0,
          Math.PI * 2
        );
        ctx.strokeStyle = `rgba(255, 255, 255, ${0.28 - w * 0.06})`;
        ctx.stroke();
      }
      ctx.restore();

      // --- Update & Draw Feed Pellets & Ripples ---
      for (let i = pellets.length - 1; i >= 0; i--) {
        const p = pellets[i];
        p.age++;

        // Drop animation from above
        if (p.currentY < p.sinkY) {
          p.currentY += 2.5;
        }

        // Bob gently
        const bob = Math.sin(time * 0.004 + p.floatOffset) * 1.8;
        const drawY = p.currentY + bob;

        // Draw pellet ripples
        for (let r = p.ripples.length - 1; r >= 0; r--) {
          const rip = p.ripples[r];
          rip.radius += 0.55;
          rip.alpha -= 0.016;
          if (rip.alpha <= 0) {
            p.ripples.splice(r, 1);
            continue;
          }
          ctx.beginPath();
          ctx.ellipse(p.x, p.sinkY, rip.radius, rip.radius * 0.55, 0, 0, Math.PI * 2);
          ctx.strokeStyle = `rgba(30, 110, 80, ${rip.alpha * 0.45})`;
          ctx.lineWidth = 1.4;
          ctx.stroke();
        }

        // Draw Pellet (Golden-brown round floating feed pellet with 3D sheen)
        ctx.save();
        ctx.beginPath();
        ctx.arc(p.x, drawY, p.radius, 0, Math.PI * 2);
        const pGrad = ctx.createRadialGradient(
          p.x - p.radius * 0.3,
          drawY - p.radius * 0.3,
          p.radius * 0.1,
          p.x,
          drawY,
          p.radius
        );
        pGrad.addColorStop(0, "#fde047"); // glossy yellow-tan highlight
        pGrad.addColorStop(0.4, "#d97706"); // rich golden brown
        pGrad.addColorStop(1, "#78350f"); // dark edge
        ctx.fillStyle = pGrad;
        ctx.shadowColor = "rgba(0, 0, 0, 0.22)";
        ctx.shadowBlur = 4;
        ctx.shadowOffsetY = 2;
        ctx.fill();

        // Feed label or shine
        ctx.beginPath();
        ctx.arc(p.x - p.radius * 0.3, drawY - p.radius * 0.3, p.radius * 0.35, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(255, 255, 255, 0.75)";
        ctx.fill();
        ctx.restore();
      }

      // --- Update & Draw Bubbles ---
      for (let b = bubbles.length - 1; b >= 0; b--) {
        const bub = bubbles[b];
        bub.y += bub.speedY;
        bub.x += Math.sin(bub.y * 0.08) * 0.4;
        bub.alpha -= 0.014;
        if (bub.alpha <= 0 || bub.y < 0) {
          bubbles.splice(b, 1);
          continue;
        }
        ctx.beginPath();
        ctx.arc(bub.x, bub.y, bub.radius, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(255, 255, 255, ${bub.alpha * 0.85})`;
        ctx.lineWidth = 1.2;
        ctx.stroke();
        // shine highlight
        ctx.beginPath();
        ctx.arc(bub.x - bub.radius * 0.3, bub.y - bub.radius * 0.3, bub.radius * 0.3, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255, 255, 255, ${bub.alpha * 0.7})`;
        ctx.fill();
      }

      // --- Update & Draw Fishes (with Feeding Interest & Eating Mechanics) ---
      for (const fish of fishes) {
        fish.tailPhase += fish.tailSpeed;

        // Feeding Behavior AI: Look for nearest floating pellet
        let nearestPellet: Pellet | null = null;
        let minDist = Infinity;

        for (const p of pellets) {
          const dx = p.x - fish.x;
          const dy = p.sinkY - fish.y;
          const dist = Math.hypot(dx, dy);
          if (dist < minDist) {
            minDist = dist;
            nearestPellet = p;
          }
        }

        // If pellets exist, fish displays "Feeding Interest"
        if (nearestPellet) {
          fish.targetX = nearestPellet.x;
          fish.targetY = nearestPellet.sinkY;
          fish.targetPelletId = nearestPellet.id;

          // Increase speed and tail wagging as fish shows excitement/interest for food
          const targetSpeed = Math.min(3.8, fish.baseSpeed * 2.3);
          fish.speed += (targetSpeed - fish.speed) * 0.08;
          fish.tailSpeed = 0.28 + (fish.speed / 4) * 0.18;

          // Eating condition: when mouth of fish touches the pellet (< 14px)
          const mouthDist = Math.hypot(nearestPellet.x - fish.x, nearestPellet.sinkY - fish.y);
          if (mouthDist < 16) {
            // Fish opens mouth & EATS pellet!
            fish.eatingTimer = 18; // mouth open animation

            // Spawn feeding air bubbles
            for (let k = 0; k < 4; k++) {
              bubbles.push({
                x: nearestPellet.x + (Math.random() - 0.5) * 8,
                y: nearestPellet.sinkY + (Math.random() - 0.5) * 6,
                radius: 2 + Math.random() * 2.5,
                speedY: -(0.8 + Math.random() * 1.2),
                alpha: 0.9,
              });
            }

            // Remove consumed pellet
            pellets = pellets.filter((p) => p.id !== nearestPellet!.id);
            eatenTotal++;
            setFedCount(eatenTotal);
            setLastFeedMsg(`🐟 ${fish.name} খাদ্য গ্রহণ করেছে! (খাদ্য খেয়েছে)`);
          }
        } else {
          // No pellets: casual smooth roaming around the pond
          fish.targetPelletId = null;
          fish.speed += (fish.baseSpeed - fish.speed) * 0.04;
          fish.tailSpeed = 0.16;

          // Random roaming waypoint
          const distToWaypoint = Math.hypot(fish.targetX - fish.x, fish.targetY - fish.y);
          if (distToWaypoint < 30 || Math.random() < 0.008) {
            fish.targetX = width * 0.2 + Math.random() * (width * 0.6);
            fish.targetY = height * 0.2 + Math.random() * (height * 0.6);
          }
        }

        // Steer fish smoothly toward target
        const targetAngle = Math.atan2(fish.targetY - fish.y, fish.targetX - fish.x);
        let angleDiff = targetAngle - fish.angle;
        while (angleDiff < -Math.PI) angleDiff += Math.PI * 2;
        while (angleDiff > Math.PI) angleDiff -= Math.PI * 2;

        const maxTurn = nearestPellet ? 0.09 : 0.05; // sharper turns when darting for food
        fish.angle += Math.max(-maxTurn, Math.min(maxTurn, angleDiff));

        // Move fish
        fish.x += Math.cos(fish.angle) * fish.speed;
        fish.y += Math.sin(fish.angle) * fish.speed;

        // Boundary containment within oval pond
        const edgePad = 28;
        if (fish.x < edgePad) fish.angle = 0;
        if (fish.x > width - edgePad) fish.angle = Math.PI;
        if (fish.y < edgePad) fish.angle = Math.PI / 2;
        if (fish.y > height - edgePad) fish.angle = -Math.PI / 2;

        if (fish.eatingTimer > 0) fish.eatingTimer--;

        // --- DRAW FISH (Top-down Realistic View with Swaying Tail) ---
        ctx.save();
        ctx.translate(fish.x, fish.y);
        ctx.rotate(fish.angle);

        const sz = fish.size;
        const tailAngle = Math.sin(fish.tailPhase) * 0.42;

        // Soft fish shadow on pond bottom
        ctx.save();
        ctx.translate(6, 12);
        ctx.beginPath();
        ctx.ellipse(0, 0, sz * 0.48, sz * 0.2, 0, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(20, 60, 40, 0.12)";
        ctx.fill();
        ctx.restore();

        // 1. Pectoral Fins (flare out gently)
        const finWave = Math.sin(fish.tailPhase * 0.8) * 0.15;
        ctx.save();
        ctx.fillStyle = fish.colorFin;
        ctx.globalAlpha = 0.85;

        // Left pectoral fin
        ctx.save();
        ctx.translate(sz * 0.1, -sz * 0.16);
        ctx.rotate(-0.4 + finWave);
        ctx.beginPath();
        ctx.ellipse(0, 0, sz * 0.24, sz * 0.09, -0.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // Right pectoral fin
        ctx.save();
        ctx.translate(sz * 0.1, sz * 0.16);
        ctx.rotate(0.4 - finWave);
        ctx.beginPath();
        ctx.ellipse(0, 0, sz * 0.24, sz * 0.09, 0.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        ctx.restore();

        // 2. Waving Tail (Caudal Peduncle + Caudal Fin)
        ctx.save();
        ctx.translate(-sz * 0.38, 0);
        ctx.rotate(tailAngle);

        // Tail stem
        ctx.beginPath();
        ctx.moveTo(0, -sz * 0.1);
        ctx.lineTo(-sz * 0.25, -sz * 0.05);
        ctx.lineTo(-sz * 0.25, sz * 0.05);
        ctx.lineTo(0, sz * 0.1);
        ctx.closePath();
        ctx.fillStyle = fish.colorBody;
        ctx.fill();

        // Caudal fin (tail fan)
        ctx.translate(-sz * 0.25, 0);
        ctx.rotate(tailAngle * 0.5);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(-sz * 0.25, -sz * 0.32, -sz * 0.36, -sz * 0.28);
        ctx.quadraticCurveTo(-sz * 0.26, 0, -sz * 0.36, sz * 0.28);
        ctx.quadraticCurveTo(-sz * 0.25, sz * 0.32, 0, 0);
        ctx.closePath();

        const tailGrad = ctx.createLinearGradient(0, 0, -sz * 0.36, 0);
        tailGrad.addColorStop(0, fish.colorBody);
        tailGrad.addColorStop(1, fish.colorFin);
        ctx.fillStyle = tailGrad;
        ctx.globalAlpha = 0.92;
        ctx.fill();
        ctx.restore();

        // 3. Main Fish Body (Sleek aerodynamic tapered torpedo shape)
        ctx.beginPath();
        // Head / Snout
        ctx.moveTo(sz * 0.52, 0);
        // Top curve
        ctx.bezierCurveTo(sz * 0.38, -sz * 0.22, -sz * 0.1, -sz * 0.24, -sz * 0.4, -sz * 0.08);
        // Bottom curve back to mouth
        ctx.bezierCurveTo(-sz * 0.4, sz * 0.08, -sz * 0.1, sz * 0.24, sz * 0.38, sz * 0.22);
        ctx.closePath();

        // Fish Body Gradient (glossy shading with bright spine highlight)
        const bodyGrad = ctx.createLinearGradient(0, -sz * 0.22, 0, sz * 0.22);
        bodyGrad.addColorStop(0, fish.colorBody);
        bodyGrad.addColorStop(0.35, fish.colorBelly);
        bodyGrad.addColorStop(0.7, fish.colorBody);
        bodyGrad.addColorStop(1, fish.colorFin);

        ctx.fillStyle = bodyGrad;
        ctx.fill();

        // Subtle crisp outline so fish stands out boldly against light water
        ctx.strokeStyle = "rgba(15, 60, 35, 0.35)";
        ctx.lineWidth = 1.2;
        ctx.stroke();

        // 4. Color Pattern (Koi calico patches or tilapia stripes)
        if (fish.colorPattern) {
          ctx.save();
          ctx.fillStyle = fish.colorPattern;
          ctx.globalAlpha = 0.65;
          ctx.beginPath();
          ctx.ellipse(-sz * 0.05, -sz * 0.04, sz * 0.12, sz * 0.08, 0.4, 0, Math.PI * 2);
          ctx.fill();
          ctx.beginPath();
          ctx.ellipse(sz * 0.18, sz * 0.03, sz * 0.09, sz * 0.06, -0.3, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } else if (fish.speciesType === "tilapia") {
          // Tilapia body bars
          ctx.save();
          ctx.strokeStyle = "rgba(15, 23, 42, 0.35)";
          ctx.lineWidth = 2;
          for (let s = -0.25; s <= 0.25; s += 0.12) {
            ctx.beginPath();
            ctx.moveTo(sz * s, -sz * 0.15);
            ctx.lineTo(sz * s, sz * 0.15);
            ctx.stroke();
          }
          ctx.restore();
        }

        // 5. Dorsal Fin (along spine)
        ctx.save();
        ctx.beginPath();
        ctx.ellipse(0, 0, sz * 0.26, sz * 0.04, 0, 0, Math.PI * 2);
        ctx.fillStyle = fish.colorFin;
        ctx.globalAlpha = 0.8;
        ctx.fill();
        ctx.restore();

        // 6. Eyes (black pupil + white sclera)
        const eyeX = sz * 0.38;
        const eyeY = sz * 0.11;
        // Left eye
        ctx.beginPath();
        ctx.arc(eyeX, -eyeY, sz * 0.045, 0, Math.PI * 2);
        ctx.fillStyle = "#ffffff";
        ctx.fill();
        ctx.beginPath();
        ctx.arc(eyeX + 0.5, -eyeY, sz * 0.026, 0, Math.PI * 2);
        ctx.fillStyle = "#0f172a";
        ctx.fill();

        // Right eye
        ctx.beginPath();
        ctx.arc(eyeX, eyeY, sz * 0.045, 0, Math.PI * 2);
        ctx.fillStyle = "#ffffff";
        ctx.fill();
        ctx.beginPath();
        ctx.arc(eyeX + 0.5, eyeY, sz * 0.026, 0, Math.PI * 2);
        ctx.fillStyle = "#0f172a";
        ctx.fill();

        // 7. Mouth Animation (Opens when eating pellet!)
        if (fish.eatingTimer > 0) {
          ctx.beginPath();
          ctx.arc(sz * 0.52, 0, sz * 0.08, -Math.PI / 2, Math.PI / 2);
          ctx.fillStyle = "#b91c1c"; // open red mouth
          ctx.fill();
        }

        ctx.restore();
      }

      ctx.restore();
      animId = requestAnimationFrame(render);
    }

    animId = requestAnimationFrame(render);

    // --- Interactive User Feeding: Tap/Click anywhere to drop feed pellets ---
    function handleCanvasClick(e: MouseEvent | TouchEvent) {
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      let clientX = 0;
      let clientY = 0;
      if ("touches" in e) {
        if (!e.touches[0]) return;
        clientX = e.touches[0].clientX;
        clientY = e.touches[0].clientY;
      } else {
        clientX = e.clientX;
        clientY = e.clientY;
      }
      const tapX = clientX - rect.left;
      const tapY = clientY - rect.top;
      addPellets(tapX, tapY, 3);
    }

    canvas.addEventListener("click", handleCanvasClick);
    canvas.addEventListener("touchstart", handleCanvasClick, { passive: true });

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener("resize", resize);
      canvas.removeEventListener("click", handleCanvasClick);
      canvas.removeEventListener("touchstart", handleCanvasClick);
    };
  }, [compact]);

  return (
    <div className={`relative flex flex-col items-center w-full ${className}`}>
      {/* Interactive Pond Canvas Container */}
      <div className="relative w-full max-w-[420px] aspect-[4/3] rounded-[32px] overflow-hidden shadow-[0_16px_40px_rgba(27,107,66,0.14)] border border-emerald-100 bg-[#eef8f2] cursor-pointer group">
        <canvas
          ref={canvasRef}
          className="w-full h-full block select-none touch-none"
          title="পুকুরের খাদ্য গ্রহণ দৃশ্য — ট্যাপ করে খাবার দিন"
        />

        {/* Live Feeding Counter Badge */}
        <div className="absolute top-3 left-3 bg-white/90 backdrop-blur px-3 py-1.5 rounded-full border border-emerald-200/80 shadow-xs flex items-center gap-2 pointer-events-none">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
          <span className="text-[13px] font-bold text-[#1b6b42]">
            খাদ্য গ্রহণ: {fedCount} বার
          </span>
        </div>

        {/* Prompt Hint */}
        <div className="absolute bottom-3 inset-x-3 text-center pointer-events-none">
          <div className="inline-flex items-center gap-1.5 bg-white/90 backdrop-blur px-3 py-1 rounded-full border border-emerald-100 shadow-2xs text-[13px] font-medium text-[#1b6b42]">
            <span>👆 স্পর্শ করে খাবার দিন</span>
            <span className="text-muted">•</span>
            <span className="text-[12px] opacity-85 truncate max-w-[190px]">
              {lastFeedMsg}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
