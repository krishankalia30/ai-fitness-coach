"use client";

import React, { Suspense, useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  Camera,
  RotateCcw,
  ShieldAlert,
  Square,
  Play,
  Activity,
} from "lucide-react";

type ExerciseMode = "squats" | "pushups";

interface Landmark {
  x: number;
  y: number;
  z?: number;
  visibility?: number;
}

function calcAngle(a: Landmark, b: Landmark, c: Landmark): number {
  const radians =
    Math.atan2(c.y - b.y, c.x - b.x) - Math.atan2(a.y - b.y, a.x - b.x);
  let angle = Math.abs((radians * 180.0) / Math.PI);
  if (angle > 180) angle = 360 - angle;
  return Math.round(angle);
}

const POSE_CONNECTIONS: [number, number][] = [
  [11, 12],
  [11, 13],
  [13, 15],
  [12, 14],
  [14, 16],
  [11, 23],
  [12, 24],
  [23, 24],
  [23, 25],
  [25, 27],
  [24, 26],
  [26, 28],
];

function FormCoachContent() {
  const searchParams = useSearchParams();
  const initialMode = searchParams.get("exercise") === "pushups" ? "pushups" : "squats";

  const [mode, setMode] = useState<ExerciseMode>(initialMode);
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [modelStatus, setModelStatus] = useState<"idle" | "loading" | "ready" | "error">("idle");

  const [repCount, setRepCount] = useState(0);
  const [phase, setPhase] = useState<"up" | "down">("up");
  const [feedback, setFeedback] = useState<string>(
    "Position your full body in frame and press Start Camera."
  );
  const [metrics, setMetrics] = useState<{
    primaryAngle: number;
    secondaryAngle: number;
    postureNote: string;
  }>({
    primaryAngle: 0,
    secondaryAngle: 0,
    postureNote: "Waiting for pose...",
  });

  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const phaseRef = useRef<"up" | "down">("up");
  const modeRef = useRef<ExerciseMode>(mode);

  useEffect(() => {
    modeRef.current = mode;
  }, [mode]);

  const handleModeChange = (nextMode: ExerciseMode) => {
    setMode(nextMode);
    modeRef.current = nextMode;
    setRepCount(0);
    phaseRef.current = "up";
    setPhase("up");
  };

  const stopCamera = useCallback(() => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setCameraActive(false);
  }, []);

  useEffect(() => {
    return () => stopCamera();
  }, [stopCamera]);

  const startFormAnalysis = async () => {
    setCameraError(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError("Camera access is not supported in this browser.");
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 1280 }, height: { ideal: 720 }, facingMode: "user" },
      });
      streamRef.current = stream;
      setCameraActive(true);
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
    } catch {
      setCameraError(
        "Camera permission denied or no camera found. Please enable camera permissions in your browser settings and retry."
      );
      return;
    }

    setModelStatus("loading");
    try {
      const vision = await import("@mediapipe/tasks-vision");
      const { FilesetResolver, PoseLandmarker } = vision;
      const fileset = await FilesetResolver.forVisionTasks(
        "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm"
      );
      const landmarker = await PoseLandmarker.createFromOptions(fileset, {
        baseOptions: {
          modelAssetPath:
            "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task",
          delegate: "GPU",
        },
        runningMode: "VIDEO",
        numPoses: 1,
      });

      setModelStatus("ready");
      setFeedback("Pose Landmarker ready! Begin your reps.");

      let lastVideoTime = -1;
      const renderLoop = () => {
        const video = videoRef.current;
        const canvas = canvasRef.current;
        if (!video || !canvas || !streamRef.current) return;

        if (video.readyState >= 2 && video.currentTime !== lastVideoTime) {
          lastVideoTime = video.currentTime;
          canvas.width = video.videoWidth;
          canvas.height = video.videoHeight;
          const ctx = canvas.getContext("2d");
          if (ctx) {
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            const result = landmarker.detectForVideo(video, performance.now());
            const landmarks = result.landmarks?.[0] as Landmark[] | undefined;

            if (landmarks && landmarks.length >= 29) {
              // Draw skeleton
              ctx.strokeStyle = "#B8F36B";
              ctx.lineWidth = 3;
              POSE_CONNECTIONS.forEach(([i, j]) => {
                const a = landmarks[i];
                const b = landmarks[j];
                if ((a.visibility ?? 1) > 0.4 && (b.visibility ?? 1) > 0.4) {
                  ctx.beginPath();
                  ctx.moveTo(a.x * canvas.width, a.y * canvas.height);
                  ctx.lineTo(b.x * canvas.width, b.y * canvas.height);
                  ctx.stroke();
                }
              });

              landmarks.slice(11, 29).forEach((lm) => {
                if ((lm.visibility ?? 1) > 0.4) {
                  ctx.fillStyle = "#9271FF";
                  ctx.beginPath();
                  ctx.arc(lm.x * canvas.width, lm.y * canvas.height, 5, 0, 2 * Math.PI);
                  ctx.fill();
                }
              });

              // Exercise-specific form & rep logic
              if (modeRef.current === "squats") {
                const hip = landmarks[24];
                const knee = landmarks[26];
                const ankle = landmarks[28];
                const shoulder = landmarks[12];

                const kneeAngle = calcAngle(hip, knee, ankle);
                const torsoAngle = calcAngle(shoulder, hip, knee);
                const depthOk = hip.y >= knee.y - 0.06;

                if (kneeAngle < 105 && phaseRef.current === "up") {
                  phaseRef.current = "down";
                  setPhase("down");
                } else if (kneeAngle > 155 && phaseRef.current === "down") {
                  phaseRef.current = "up";
                  setPhase("up");
                  setRepCount((c) => c + 1);
                }

                const note =
                  torsoAngle < 65
                    ? "Keep chest lifted — avoid excessive forward torso lean"
                    : depthOk
                      ? "Great squat depth!"
                      : "Lower hips toward knee level for full depth";

                setFeedback(note);
                setMetrics({
                  primaryAngle: kneeAngle,
                  secondaryAngle: torsoAngle,
                  postureNote: depthOk ? "Parallel+ Depth" : "Descending",
                });
              } else {
                // Push-ups
                const shoulder = landmarks[12];
                const elbow = landmarks[14];
                const wrist = landmarks[16];
                const hip = landmarks[24];
                const ankle = landmarks[28];

                const elbowAngle = calcAngle(shoulder, elbow, wrist);
                const bodyAlignment = calcAngle(shoulder, hip, ankle);

                if (elbowAngle < 95 && phaseRef.current === "up") {
                  phaseRef.current = "down";
                  setPhase("down");
                } else if (elbowAngle > 155 && phaseRef.current === "down") {
                  phaseRef.current = "up";
                  setPhase("up");
                  setRepCount((c) => c + 1);
                }

                const aligned = bodyAlignment >= 155;
                const note = aligned
                  ? elbowAngle < 95
                    ? "Good bottom depth — press up!"
                    : "Solid plank alignment"
                  : "Brace core — keep hips in line with shoulders and ankles";

                setFeedback(note);
                setMetrics({
                  primaryAngle: elbowAngle,
                  secondaryAngle: bodyAlignment,
                  postureNote: aligned ? "Aligned Plank" : "Hip Sag/Pike",
                });
              }
            }
          }
        }
        rafRef.current = requestAnimationFrame(renderLoop);
      };
      rafRef.current = requestAnimationFrame(renderLoop);
    } catch {
      setModelStatus("error");
      setFeedback("Could not load MediaPipe Pose Landmarker WASM model. Check network access.");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/workouts"
          className="inline-flex items-center gap-2 text-sm text-[#92949F] hover:text-white"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Workouts
        </Link>

        <div className="flex gap-2 p-1 rounded-xl bg-[#17181D] border border-[#24262F]">
          <button
            onClick={() => handleModeChange("squats")}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition ${
              mode === "squats" ? "bg-[#B8F36B] text-[#101114]" : "text-[#92949F]"
            }`}
          >
            Squats
          </button>
          <button
            onClick={() => handleModeChange("pushups")}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition ${
              mode === "pushups" ? "bg-[#B8F36B] text-[#101114]" : "text-[#92949F]"
            }`}
          >
            Push-ups
          </button>
        </div>
      </div>

      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-white flex items-center gap-2.5">
          <Camera className="w-7 h-7 text-[#9271FF]" /> AI Camera Form Coach
        </h1>
        <p className="text-sm text-[#92949F]">
          Real-time MediaPipe Pose Landmarker skeleton overlay, repetition counting, and posture cues.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Video & Canvas Overlay */}
        <div className="lg:col-span-8 bg-[#17181D] border border-[#24262F] rounded-3xl p-4 space-y-4">
          <div className="relative w-full aspect-video rounded-2xl bg-[#0D0E11] overflow-hidden border border-[#262832] flex items-center justify-center">
            <video
              ref={videoRef}
              playsInline
              muted
              className={`w-full h-full object-cover ${cameraActive ? "block" : "hidden"}`}
            />
            <canvas
              ref={canvasRef}
              className="absolute inset-0 w-full h-full pointer-events-none"
            />
            {!cameraActive && (
              <div className="text-center p-6 space-y-3">
                <Camera className="w-12 h-12 text-[#9271FF] mx-auto" />
                <p className="text-sm text-[#92949F] max-w-sm">
                  {cameraError ||
                    "Position your device so your full body is visible from the side or 45-degree angle."}
                </p>
                <button
                  onClick={startFormAnalysis}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#B8F36B] text-[#101114] text-xs font-bold"
                >
                  <Play className="w-4 h-4 fill-current" />
                  {cameraError ? "Retry Camera" : "Start Camera"}
                </button>
              </div>
            )}
          </div>

          {cameraActive && (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="text-xs text-[#92949F]">
                Model:{" "}
                <span className="text-white font-semibold capitalize">{modelStatus}</span>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => setRepCount(0)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#202127] text-xs font-semibold text-white"
                >
                  <RotateCcw className="w-3.5 h-3.5" /> Reset Reps
                </button>
                <button
                  onClick={stopCamera}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-red-500/20 border border-red-500/40 text-xs font-bold text-red-300"
                >
                  <Square className="w-3.5 h-3.5 fill-current" /> Stop Camera
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Live Telemetry & Form Cues */}
        <div className="lg:col-span-4 space-y-4">
          <div className="bg-[#17181D] border border-[#24262F] rounded-3xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-[#92949F]">
                Repetitions ({mode === "squats" ? "Squats" : "Push-ups"})
              </span>
              <span className="text-xs px-2.5 py-0.5 rounded-full bg-[#9271FF]/20 text-[#d8cbff] font-semibold uppercase">
                Phase: {phase}
              </span>
            </div>
            <div className="text-5xl font-extrabold text-[#B8F36B]">{repCount}</div>

            <div className="p-3.5 rounded-2xl bg-[#202127] border border-[#2C2F3A] space-y-1">
              <div className="text-[11px] font-semibold text-[#9271FF] flex items-center gap-1.5">
                <Activity className="w-3.5 h-3.5" /> Live Form Feedback
              </div>
              <p className="text-sm font-semibold text-white">{feedback}</p>
            </div>

            <div className="grid grid-cols-2 gap-2.5 text-xs">
              <div className="p-3 rounded-xl bg-[#202127]">
                <div className="text-[#92949F]">
                  {mode === "squats" ? "Knee Angle" : "Elbow Angle"}
                </div>
                <div className="text-lg font-bold text-white mt-0.5">
                  {metrics.primaryAngle}°
                </div>
              </div>
              <div className="p-3 rounded-xl bg-[#202127]">
                <div className="text-[#92949F]">
                  {mode === "squats" ? "Torso Angle" : "Body Line"}
                </div>
                <div className="text-lg font-bold text-white mt-0.5">
                  {metrics.secondaryAngle}°
                </div>
              </div>
            </div>

            <div className="text-xs text-[#92949F]">
              Check: <strong className="text-white">{metrics.postureNote}</strong>
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-[#17181D] border border-[#24262F] text-[11px] text-[#92949F] flex items-start gap-2.5">
            <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
            <span>
              Camera pose estimation is an informational training aid and does not provide medical-grade accuracy or guarantee injury prevention. Stop immediately if you experience pain.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function FormCoachPage() {
  return (
    <Suspense fallback={<div className="p-8 text-sm text-[#92949F]">Loading AI Form Coach...</div>}>
      <FormCoachContent />
    </Suspense>
  );
}
