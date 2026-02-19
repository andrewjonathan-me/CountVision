import { useState, useEffect, useRef } from 'react'
import {
  Play,
  Pause,
  Rewind,
  FastForward,
  Activity,
  Users,
  Upload,
  ScanFace,
  ChevronRight,
  Linkedin
} from 'lucide-react'
import { Button } from "@/components/ui/button"
import { Slider } from "@/components/ui/slider"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Switch } from "@/components/ui/switch"
import { cn } from "@/lib/utils"

interface Stats {
  current_ids: number[];
  all_ids: number[];
  total_seen: number;
  paused: boolean;
  focus_mode: boolean;
  selected_id: number | null;
  show_skeletons: boolean;
  active_ids?: number[]; // Legacy
  current_frame: number;
  total_frames: number;
}

const API_BASE = 'http://localhost:8000';

function App() {
  const [videoId, setVideoId] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [stats, setStats] = useState<Stats>({
    current_ids: [],
    all_ids: [],
    total_seen: 0,
    paused: false,
    focus_mode: false,
    selected_id: null,
    show_skeletons: true,
    current_frame: 0,
    total_frames: 100
  });

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setUploading(true);
    const formData = new FormData();
    formData.append('file', file);

    try {
      const response = await fetch(`${API_BASE}/upload`, {
        method: 'POST',
        body: formData,
      });
      const data = await response.json();
      setVideoId(data.video_id);
    } catch (error) {
      console.error("Upload failed", error);
      alert("Upload failed!");
    } finally {
      setUploading(false);
    }
  };

  // Poll stats
  useEffect(() => {
    if (!videoId) return;

    const interval = setInterval(async () => {
      try {
        const res = await fetch(`${API_BASE}/stats/${videoId}`);
        if (res.ok) {
          const data = await res.json();
          // console.log("Stats received:", data); 
          setStats(data);
        }
      } catch (e) {
        console.error("Stats fetch error:", e);
      }
    }, 500);

    return () => clearInterval(interval);
  }, [videoId]);

  // Controls
  const togglePause = async () => {
    // Optimistic update
    setStats(s => ({ ...s, paused: !s.paused }));
    await fetch(`${API_BASE}/control/${videoId}/pause`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ paused: !stats.paused })
    });
  };

  const seek = async (seconds: number) => {
    await fetch(`${API_BASE}/control/${videoId}/seek`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ seconds })
    });
  };

  const toggleFocus = async (id: number) => {
    const newId = stats.selected_id === id ? null : id;
    // Optimistic
    setStats(s => ({ ...s, selected_id: newId, focus_mode: !!newId }));
    await fetch(`${API_BASE}/control/${videoId}/focus`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: newId })
    });
  };

  const toggleSkeletons = async () => {
    // Optimistic
    setStats(s => ({ ...s, show_skeletons: !s.show_skeletons }));
    await fetch(`${API_BASE}/control/${videoId}/config`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ show_skeletons: !stats.show_skeletons })
    });
  }

  // Sorting Logic: Active (visible) IDs first, then numerically
  const sortedIds = [...stats.all_ids].sort((a, b) => {
    const aVisible = stats.current_ids.includes(a);
    const bVisible = stats.current_ids.includes(b);
    if (aVisible && !bVisible) return -1;
    if (!aVisible && bVisible) return 1;
    return b - a; // Newest first
  });

  return (
    <div className="min-h-screen bg-background text-foreground font-sans selection:bg-neon-blue/30">
      {/* Header */}
      <header className="border-b border-border/40 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 sticky top-0 z-50">
        <div className="container max-w-7xl mx-auto h-16 flex items-center justify-between px-4">
          <div className="flex items-center gap-3">
            {/* Logo Image */}
            <img src="/logo.jpg" alt="CountVision Logo" className="w-8 h-8 rounded-md object-cover border border-border" />
            <div>
              <h1 className="text-xl font-bold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-neon-blue to-neon-purple leading-none">
                CountVision
              </h1>
              <p className="text-[10px] text-muted-foreground font-mono tracking-widest uppercase">
                Portfolio by Andrew Jonathan
              </p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <a
              href="https://www.linkedin.com/in/andrewjonathan-me/"
              target="_blank"
              rel="noreferrer"
              className="hidden md:flex items-center gap-2 hover:text-neon-blue transition-colors"
            >
              <span className="text-xs font-medium">Connect on LinkedIn</span>
              <Linkedin className="w-4 h-4" />
            </a>
            <div className="hidden md:flex items-center gap-2 px-3 py-1 rounded-full bg-secondary/50 border border-border text-xs font-mono text-muted-foreground">
              <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></span>
              SYSTEM ONLINE
            </div>
          </div>
        </div>
      </header>

      <main className="container max-w-7xl mx-auto p-4 lg:p-8">
        {!videoId ? (
          <div className="min-h-[60vh] flex flex-col items-center justify-center p-8 lg:p-12 relative overflow-hidden" style={{ background: 'radial-gradient(circle, #0f2e42 0%, #0b1929 100%)' }}>
            {/* Background Video - Scaled/Zoomed Proportionale */}
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none overflow-hidden">
              <video
                autoPlay
                loop
                muted
                playsInline
                className="w-full h-full object-contain opacity-60 blur-[1px] scale-[2.50]"
              >
                <source src="/background.mp4" type="video/mp4" />
              </video>
            </div>

            <Card
              className="w-full max-w-2xl border-dashed border-2 bg-card/50 hover:bg-card/80 transition-all cursor-pointer group relative overflow-hidden backdrop-blur-sm"
              onClick={() => fileInputRef.current?.click()}
            >
              <CardContent className="flex flex-col items-center justify-center py-20 gap-6 relative z-10">
                <div className="w-24 h-24 rounded-full bg-secondary flex items-center justify-center group-hover:scale-110 transition-transform duration-500 ring-1 ring-border group-hover:ring-neon-blue/50">
                  <Upload className="w-10 h-10 text-muted-foreground group-hover:text-neon-blue transition-colors" />
                </div>
                <div className="text-center space-y-2">
                  <h3 className="text-2xl font-bold tracking-tight">Upload Video Footage</h3>
                  <p className="text-muted-foreground max-w-xs mx-auto">
                    Drag and drop generic video files or click to browse filesystem
                  </p>
                </div>
                {uploading && (
                  <div className="absolute inset-x-0 bottom-0 h-1 bg-neon-blue/20 overflow-hidden">
                    <div className="h-full bg-neon-blue w-1/3 animate-[shimmer_2s_infinite]"></div>
                  </div>
                )}
              </CardContent>
              <input
                ref={fileInputRef}
                type="file"
                accept="video/*"
                onChange={handleUpload}
                className="hidden"
              />
              <div className="absolute inset-0 bg-gradient-to-tr from-neon-blue/5 to-neon-purple/5 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none" />
            </Card>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">

            {/* Main Content: Video & Controls */}
            <div className="lg:col-span-8 space-y-4">
              {/* Video Player */}
              <Card className="overflow-hidden border-border/50 bg-black shadow-2xl shadow-black/50">
                <div className="relative aspect-video bg-black/90 flex items-center justify-center group">
                  <img
                    src={`${API_BASE}/stream/${videoId}`}
                    alt="Stream"
                    className="w-full h-full object-contain"
                  />
                  {/* Overlay Status */}
                  <div className="absolute top-4 left-4 flex gap-2">
                    <div className="bg-black/80 backdrop-blur border border-white/10 px-2 py-1 rounded text-[10px] font-mono text-neon-blue flex items-center gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-neon-blue animate-pulse"></span>
                      LIVE
                    </div>
                    {stats.paused && (
                      <div className="bg-yellow-500/20 backdrop-blur border border-yellow-500/30 px-2 py-1 rounded text-[10px] font-mono text-yellow-500 flex items-center gap-1">
                        PAUSED
                      </div>
                    )}
                  </div>
                </div>
              </Card>

              {/* Control Bar */}
              <Card className="p-4 flex items-center justify-between gap-4 bg-card/80 backdrop-blur">
                <div className="flex items-center gap-2">
                  <Button variant="outline" size="icon" onClick={() => seek(-5)}>
                    <Rewind className="w-4 h-4" />
                  </Button>

                  <Button
                    variant={stats.paused ? "default" : "secondary"}
                    size="icon"
                    className={cn("w-12 h-12 rounded-full", stats.paused ? "bg-neon-blue hover:bg-neon-blue/90 text-black" : "")}
                    onClick={togglePause}
                  >
                    {stats.paused ? (
                      <Play className="w-5 h-5 fill-current" />
                    ) : (
                      <Pause className="w-5 h-5 fill-current" />
                    )}
                  </Button>

                  <Button variant="outline" size="icon" onClick={() => seek(5)}>
                    <FastForward className="w-4 h-4" />
                  </Button>
                </div>

                <div className="h-8 w-px bg-border"></div>

                <div className="flex items-center gap-3 w-full">
                  <span className="text-xs font-mono text-muted-foreground w-12 text-right">
                    {Math.floor(stats.current_frame / 30)}s
                  </span>
                  <Slider
                    value={[stats.current_frame]}
                    max={stats.total_frames}
                    step={1}
                    onValueChange={(val) => {
                      // Optimistic
                      setStats(s => ({ ...s, current_frame: val[0] }));
                      fetch(`${API_BASE}/control/${videoId}/seek_frame`, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ frame: val[0] })
                      });
                    }}
                    className="flex-1 cursor-pointer"
                  />
                  <span className="text-xs font-mono text-muted-foreground w-12">
                    {Math.floor(stats.total_frames / 30)}s
                  </span>
                </div>

                <div className="flex items-center gap-3">
                  <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Skeletons</span>
                  <Switch
                    checked={stats.show_skeletons}
                    onCheckedChange={toggleSkeletons}
                  />
                </div>
              </Card>
            </div>

            {/* Sidebar: Metrics & list */}
            <div className="lg:col-span-4 space-y-6">
              {/* Metric Cards */}
              <div className="grid grid-cols-2 gap-4">
                <Card className="bg-gradient-to-br from-card to-card/50">
                  <CardHeader className="p-4 pb-2">
                    <CardTitle className="text-xs font-medium text-muted-foreground uppercase tracking-wider flex items-center gap-2">
                      <Users className="w-3 h-3" /> Active
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="p-4 pt-0">
                    <div className="text-3xl font-mono font-bold text-neon-blue">
                      {stats.current_ids.length}
                    </div>
                  </CardContent>
                </Card>

                <Card className="bg-gradient-to-br from-card to-card/50">
                  <CardHeader className="p-4 pb-2">
                    <CardTitle className="text-xs font-medium text-muted-foreground uppercase tracking-wider flex items-center gap-2">
                      <Activity className="w-3 h-3" /> Total
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="p-4 pt-0">
                    <div className="text-3xl font-mono font-bold text-foreground">
                      {stats.total_seen}
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Active Tracker List */}
              <Card className="flex flex-col h-[calc(100vh-24rem)] lg:h-[calc(100vh-20rem)] overflow-hidden border-border/60">
                <CardHeader className="p-4 border-b border-border/40 bg-muted/20">
                  <CardTitle className="text-sm font-semibold flex items-center justify-between">
                    <span>Tracking Targets</span>
                    {stats.focus_mode && (
                      <span className="text-[10px] bg-neon-blue/10 text-neon-blue px-2 py-0.5 rounded border border-neon-blue/20 animate-pulse">
                        FOCUS ACTIVE
                      </span>
                    )}
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-0 flex-1 overflow-y-auto custom-scrollbar">
                  {sortedIds.length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-full text-muted-foreground p-8 text-center">
                      <ScanFace className="w-8 h-8 mb-3 opacity-20" />
                      <p className="text-xs">No active subjects detected</p>
                    </div>
                  ) : (
                    <div className="divide-y divide-border/40">
                      {sortedIds.map(id => {
                        const isVisible = stats.current_ids.includes(id);
                        return (
                          <button
                            key={id}
                            onClick={() => toggleFocus(id)}
                            className={cn(
                              "w-full flex items-center gap-3 p-3 text-left transition-all hover:bg-muted/50",
                              stats.selected_id === id && "bg-neon-blue/5 hover:bg-neon-blue/10 border-l-2 border-l-neon-blue"
                            )}
                          >
                            <div className={cn(
                              "w-8 h-8 rounded-full flex items-center justify-center text-xs font-mono font-bold border relative",
                              stats.selected_id === id
                                ? "bg-neon-blue text-black border-neon-blue"
                                : "bg-secondary text-secondary-foreground border-border"
                            )}>
                              {id}
                              {/* Status Dot */}
                              <span className={cn(
                                "absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border-2 border-secondary",
                                isVisible ? "bg-green-500" : "bg-gray-500"
                              )}></span>
                            </div>
                            <div className="flex-1">
                              <div className="flex items-center justify-between">
                                <span className={cn("text-sm font-medium", stats.selected_id === id && "text-neon-blue")}>
                                  Subject #{id}
                                </span>
                                {stats.selected_id === id && (
                                  <ScanFace className="w-3 h-3 text-neon-blue" />
                                )}
                              </div>
                              <div className="text-[10px] text-muted-foreground flex gap-2 items-center">
                                <span className={cn(
                                  "uppercase font-bold",
                                  isVisible ? "text-green-500" : "text-gray-500"
                                )}>
                                  {isVisible ? "ON SCREEN" : "OFFLINE"}
                                </span>
                              </div>
                            </div>
                            <ChevronRight className={cn("w-4 h-4 text-muted-foreground transition-transform", stats.selected_id === id && "rotate-90 text-neon-blue")} />
                          </button>
                        )
                      })}
                    </div>
                  )}
                </CardContent>
              </Card>

              <Button
                variant="destructive"
                className="w-full"
                onClick={() => setVideoId(null)}
              >
                End Session
              </Button>
            </div>
          </div>
        )}
      </main>
    </div>
  )
}

export default App
