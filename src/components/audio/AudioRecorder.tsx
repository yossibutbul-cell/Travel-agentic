"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useAudioRecorder } from "@/hooks/useAudioRecorder";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import {
  Mic,
  Square,
  Pause,
  Play,
  Trash2,
  Upload,
  Loader2,
} from "lucide-react";
import { toast } from "sonner";

interface AudioRecorderProps {
  onRecordingComplete: (blob: Blob, duration: number) => void;
  maxDuration?: number;
  existingAudioUrl?: string;
}

function formatTime(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
}

export function AudioRecorder({
  onRecordingComplete,
  maxDuration = 600,
  existingAudioUrl,
}: AudioRecorderProps) {
  const {
    isRecording,
    isPaused,
    duration,
    audioBlob,
    audioUrl,
    error,
    startRecording,
    stopRecording,
    pauseRecording,
    resumeRecording,
    clearRecording,
  } = useAudioRecorder({
    maxDuration,
    onMaxDurationReached: () => {
      toast.warning("Maximum recording duration reached");
    },
  });

  const [isPlaying, setIsPlaying] = useState(false);
  const [playbackPosition, setPlaybackPosition] = useState(0);
  const [playbackDuration, setPlaybackDuration] = useState(0);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationRef = useRef<number | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  // Waveform visualization during recording
  useEffect(() => {
    if (!isRecording || !canvasRef.current) return;

    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Set up audio context for visualization
    navigator.mediaDevices
      .getUserMedia({ audio: true })
      .then((stream) => {
        const audioContext = new AudioContext();
        const source = audioContext.createMediaStreamSource(stream);
        const analyser = audioContext.createAnalyser();
        analyser.fftSize = 256;
        source.connect(analyser);
        analyserRef.current = analyser;

        const bufferLength = analyser.frequencyBinCount;
        const dataArray = new Uint8Array(bufferLength);

        const draw = () => {
          if (!isRecording) return;

          animationRef.current = requestAnimationFrame(draw);
          analyser.getByteFrequencyData(dataArray);

          ctx.fillStyle = "#f4f4f5";
          ctx.fillRect(0, 0, canvas.width, canvas.height);

          const barWidth = (canvas.width / bufferLength) * 2.5;
          let barHeight;
          let x = 0;

          for (let i = 0; i < bufferLength; i++) {
            barHeight = (dataArray[i] / 255) * canvas.height;

            ctx.fillStyle = `hsl(221, 83%, ${50 + (dataArray[i] / 255) * 20}%)`;
            ctx.fillRect(
              x,
              canvas.height - barHeight,
              barWidth,
              barHeight
            );

            x += barWidth + 1;
          }
        };

        draw();
      })
      .catch(console.error);

    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [isRecording]);

  // Handle playback
  useEffect(() => {
    const url = audioUrl || existingAudioUrl;
    if (!url) return;

    const audio = new Audio(url);
    audioRef.current = audio;

    audio.addEventListener("loadedmetadata", () => {
      setPlaybackDuration(audio.duration);
    });

    audio.addEventListener("timeupdate", () => {
      setPlaybackPosition(audio.currentTime);
    });

    audio.addEventListener("ended", () => {
      setIsPlaying(false);
      setPlaybackPosition(0);
    });

    return () => {
      audio.pause();
      audio.src = "";
    };
  }, [audioUrl, existingAudioUrl]);

  const togglePlayback = useCallback(() => {
    if (!audioRef.current) return;

    if (isPlaying) {
      audioRef.current.pause();
      setIsPlaying(false);
    } else {
      audioRef.current.play();
      setIsPlaying(true);
    }
  }, [isPlaying]);

  const handleSeek = useCallback((value: number[]) => {
    if (!audioRef.current) return;
    audioRef.current.currentTime = value[0];
    setPlaybackPosition(value[0]);
  }, []);

  const handleSave = useCallback(async () => {
    if (!audioBlob) return;

    setIsSaving(true);
    try {
      onRecordingComplete(audioBlob, duration);
      toast.success("Audio saved successfully!");
    } catch {
      toast.error("Failed to save audio");
    } finally {
      setIsSaving(false);
    }
  }, [audioBlob, duration, onRecordingComplete]);

  // Show error
  useEffect(() => {
    if (error) {
      toast.error(error);
    }
  }, [error]);

  const currentUrl = audioUrl || existingAudioUrl;
  const hasRecording = !!currentUrl;

  return (
    <div className="space-y-4 p-4 border rounded-lg bg-card">
      {/* Recording Controls */}
      {!hasRecording && (
        <div className="space-y-4">
          {/* Waveform Canvas */}
          {isRecording && (
            <div className="relative">
              <canvas
                ref={canvasRef}
                width={400}
                height={100}
                className="w-full h-24 rounded-lg"
              />
              <div className="absolute top-2 right-2 flex items-center gap-2 bg-black/50 text-white px-2 py-1 rounded text-sm">
                <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
                {formatTime(duration)}
              </div>
            </div>
          )}

          {/* Start/Stop Recording */}
          <div className="flex items-center justify-center gap-4">
            {!isRecording ? (
              <Button
                onClick={startRecording}
                size="lg"
                className="gap-2"
              >
                <Mic className="h-5 w-5" />
                Start Recording
              </Button>
            ) : (
              <>
                {isPaused ? (
                  <Button onClick={resumeRecording} variant="outline" size="lg">
                    <Play className="h-5 w-5" />
                  </Button>
                ) : (
                  <Button onClick={pauseRecording} variant="outline" size="lg">
                    <Pause className="h-5 w-5" />
                  </Button>
                )}
                <Button
                  onClick={stopRecording}
                  variant="destructive"
                  size="lg"
                  className="gap-2"
                >
                  <Square className="h-5 w-5" />
                  Stop
                </Button>
              </>
            )}
          </div>

          {isRecording && (
            <p className="text-center text-sm text-muted-foreground">
              {formatTime(duration)} / {formatTime(maxDuration)}
            </p>
          )}

          {!isRecording && (
            <p className="text-center text-sm text-muted-foreground">
              Click to start recording your audio guide
            </p>
          )}
        </div>
      )}

      {/* Playback Controls */}
      {hasRecording && (
        <div className="space-y-4">
          {/* Progress Bar */}
          <div className="space-y-2">
            <Slider
              value={[playbackPosition]}
              max={playbackDuration || 100}
              step={0.1}
              onValueChange={handleSeek}
              className="cursor-pointer"
            />
            <div className="flex justify-between text-sm text-muted-foreground">
              <span>{formatTime(Math.floor(playbackPosition))}</span>
              <span>{formatTime(Math.floor(playbackDuration))}</span>
            </div>
          </div>

          {/* Playback Buttons */}
          <div className="flex items-center justify-center gap-4">
            <Button
              onClick={togglePlayback}
              variant="outline"
              size="lg"
              className="gap-2"
            >
              {isPlaying ? (
                <>
                  <Pause className="h-5 w-5" />
                  Pause
                </>
              ) : (
                <>
                  <Play className="h-5 w-5" />
                  Play
                </>
              )}
            </Button>

            {audioBlob && (
              <>
                <Button
                  onClick={handleSave}
                  size="lg"
                  className="gap-2"
                  disabled={isSaving}
                >
                  {isSaving ? (
                    <Loader2 className="h-5 w-5 animate-spin" />
                  ) : (
                    <Upload className="h-5 w-5" />
                  )}
                  Save Audio
                </Button>

                <Button
                  onClick={clearRecording}
                  variant="destructive"
                  size="lg"
                  className="gap-2"
                >
                  <Trash2 className="h-5 w-5" />
                  Re-record
                </Button>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
