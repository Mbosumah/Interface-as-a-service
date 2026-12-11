"use client";

import { usePathname, useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";

import {
  DISCOUNT,
  IDS,
  PERSONAS,
  SCENARIOS,
  SC_PERSONA,
  activityLine,
  blankRuns,
  clamp01,
  curStepOf,
  endOf,
  fillText,
  limitOf,
  pendingOf,
  routeQuery,
  type Decisions,
  type GateDef,
  type Persona,
  type RunState,
  type ScId,
  type View,
} from "@/data/world";
import {
  approveDiscount,
  counterDiscount,
  invalidateDeskEpoch,
  loadDesk,
  openDiscount,
  proposeNorthwind,
  rejectDiscount,
  resetDesk,
  type DeskAction,
} from "@/lib/desk-client";

const PATH: Record<View, string> = {
  run: "/",
  plays: "/plays",
  agents: "/agents",
  setup: "/setup",
  admin: "/insights",
  access: "/access",
  inbox: "/inbox",
};

export function viewFromPath(path: string): View {
  if (path.startsWith("/plays")) return "plays";
  if (path.startsWith("/agents")) return "agents";
  if (path.startsWith("/setup")) return "setup";
  if (path.startsWith("/insights")) return "admin";
  if (path.startsWith("/access")) return "access";
  if (path.startsWith("/inbox")) return "inbox";
  return "run";
}

type SpeechRec = {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((event: { results: { length: number; [index: number]: { 0: { transcript: string } } } }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
};

function speechHost() {
  return window as unknown as {
    SpeechRecognition?: new () => SpeechRec;
    webkitSpeechRecognition?: new () => SpeechRec;
  };
}

type IaasValue = {
  view: View;
  go: (view: View) => void;
  persona: Persona;
  setPersona: (persona: Persona) => void;
  personaObj: (typeof PERSONAS)[number];
  scId: ScId;
  sc: (typeof SCENARIOS)[ScId];
  runs: Record<ScId, RunState>;
  query: string;
  setQuery: (value: string) => void;
  more: boolean;
  setMore: (value: boolean) => void;
  workOpen: boolean;
  setWorkOpen: (value: boolean) => void;
  detOpen: boolean;
  setDetOpen: (value: boolean) => void;
  workTab: "map" | "handoffs" | "timeline";
  setWorkTab: (value: "map" | "handoffs" | "timeline") => void;
  drawer: boolean;
  setDrawer: (value: boolean) => void;
  sel: string;
  setSel: (value: string) => void;
  showPerm: boolean;
  setShowPerm: (value: boolean) => void;
  hoverLane: string;
  setHoverLane: (value: string) => void;
  edits: Record<string, string>;
  setEdits: (value: Record<string, string> | ((prev: Record<string, string>) => Record<string, string>)) => void;
  editing: string;
  setEditing: (value: string) => void;
  draftOpen: string;
  setDraftOpen: (value: string) => void;
  trayOpen: boolean;
  micMenu: boolean;
  userMenu: boolean;
  skinsOpen: boolean;
  setSkinsOpen: (value: boolean) => void;
  closeMenus: () => void;
  toggleMicMenu: () => void;
  toggleUserMenu: () => void;
  toggleTray: () => void;
  saveOpen: boolean;
  setSaveOpen: (value: boolean) => void;
  saved: Record<string, boolean>;
  playName: string;
  setPlayName: (value: string) => void;
  requested: string[];
  requestAccess: (key: string) => void;
  voiceMode: boolean;
  setVoiceMode: (value: boolean) => void;
  listening: boolean;
  transcript: string;
  voiceNote: string;
  speaking: boolean;
  lastSpoken: string;
  statusLine: string;
  heard: string;
  approvalListening: boolean;
  caps: { sr: boolean; tts: boolean };
  busy: boolean;
  deskError: string;
  discountAction: DeskAction | null;
  run: (id: ScId) => void;
  choose: (id: ScId, keep?: boolean) => void;
  atHome: boolean;
  goHome: () => void;
  breakOpen: boolean;
  breakCard: { text: string; audit: string } | null;
  blockedExtra: { label: string; audit: string }[];
  openBreak: () => void;
  refuseBreak: (kind: "margin" | "self") => void;
  counterDana: (pct: number) => void;
  decide: (gate: string, value: string) => void;
  startMic: () => void;
  stopSpeak: () => void;
  speak: (text: string, onEnd?: () => void) => void;
  listenApproval: (gate: GateDef) => void;
  onScrub: (value: number) => void;
  togglePlay: () => void;
  savePlay: () => void;
  fill: (text: string) => string;
  started: boolean;
  finished: boolean;
  prog: number;
};

const IaasContext = createContext<IaasValue | null>(null);

export function useIaas() {
  const value = useContext(IaasContext);
  if (!value) throw new Error("useIaas must be used inside IaasProvider");
  return value;
}

export function IaasProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const view = viewFromPath(pathname);
  const [persona, setPersonaState] = useState<Persona>("sam");
  const [atHome, setAtHome] = useState(true);
  const [breakOpen, setBreakOpen] = useState(false);
  const [breakCard, setBreakCard] = useState<{ text: string; audit: string } | null>(null);
  const [blockedExtra, setBlockedExtra] = useState<{ label: string; audit: string }[]>([]);
  const [scId, setScId] = useState<ScId>("discount");
  const [runs, setRuns] = useState<Record<ScId, RunState>>(blankRuns);
  const [query, setQuery] = useState(DISCOUNT.query);
  const [more, setMore] = useState(false);
  const [workOpen, setWorkOpen] = useState(false);
  const [detOpen, setDetOpen] = useState(false);
  const [workTab, setWorkTab] = useState<"map" | "handoffs" | "timeline">("map");
  const [drawer, setDrawer] = useState(false);
  const [sel, setSel] = useState("dealdesk");
  const [showPerm, setShowPerm] = useState(true);
  const [hoverLane, setHoverLane] = useState("");
  const [edits, setEdits] = useState<Record<string, string>>({});
  const [editing, setEditing] = useState("");
  const [draftOpen, setDraftOpen] = useState("");
  const [trayOpen, setTrayOpen] = useState(false);
  const [micMenu, setMicMenu] = useState(false);
  const [userMenu, setUserMenu] = useState(false);
  const [skinsOpen, setSkinsOpen] = useState(false);
  const [saveOpen, setSaveOpen] = useState(false);
  const [saved, setSaved] = useState<Record<string, boolean>>({});
  const [playName, setPlayName] = useState(DISCOUNT.playName);
  const [requested, setRequested] = useState<string[]>([]);
  const [voiceMode, setVoiceMode] = useState(false);
  const [listening, setListening] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [voiceNote, setVoiceNote] = useState("");
  const [speaking, setSpeaking] = useState(false);
  const [lastSpoken, setLastSpoken] = useState("");
  const [heard, setHeard] = useState("");
  const [approvalListening, setApprovalListening] = useState(false);
  const [caps, setCaps] = useState({ sr: false, tts: false });
  const [busy, setBusy] = useState(false);
  const [deskError, setDeskError] = useState("");
  const [discountAction, setDiscountAction] = useState<DeskAction | null>(null);

  const recRef = useRef<SpeechRec | null>(null);
  const typeRef = useRef<number | null>(null);
  const spokenRef = useRef("");
  const scIdRef = useRef(scId);
  const runsRef = useRef(runs);
  const personaRef = useRef(persona);
  const voiceModeRef = useRef(voiceMode);
  const ignoreHydrate = useRef(false);
  const resetPromise = useRef<Promise<unknown> | null>(null);
  useEffect(() => {
    scIdRef.current = scId;
    runsRef.current = runs;
    personaRef.current = persona;
    voiceModeRef.current = voiceMode;
  }, [persona, runs, scId, voiceMode]);

  const go = useCallback(
    (next: View) => {
      const path = PATH[next];
      if (pathname !== path) router.push(path);
    },
    [pathname, router],
  );

  const setPersona = useCallback((next: Persona) => {
    setPersonaState(next);
  }, []);

  const closeMenus = useCallback(() => {
    setMicMenu(false);
    setUserMenu(false);
    setTrayOpen(false);
  }, []);

  const goHome = useCallback(() => {
    setAtHome(true);
    setWorkOpen(false);
    setDetOpen(false);
    setDrawer(false);
    setDeskError("");
    setBreakOpen(false);
    setBreakCard(null);
    closeMenus();
    if (pathname !== "/") router.push("/");
  }, [closeMenus, pathname, router]);

  const applyLocal = useCallback((gate: string, value: string, extra?: Record<string, string>) => {
    const id = scIdRef.current;
    setApprovalListening(false);
    setDetOpen(false);
    setRuns((prev) => {
      const current = prev[id];
      return { ...prev, [id]: { ...current, dec: { ...current.dec, [gate]: value, ...(extra ?? {}) }, playing: true } };
    });
    if (gate === "dana") setPersonaState(SC_PERSONA[id]);
  }, []);

  const runScenario = useCallback((id: ScId) => {
    setAtHome(false);
    setPersonaState(SC_PERSONA[id]);
    setScId(id);
    setDetOpen(false);
    setDrawer(false);
    setWorkTab("map");
    setWorkOpen(false);
    setSaveOpen(false);
    setEdits({});
    setEditing("");
    setDraftOpen("");
    setDeskError("");
    setSel(SCENARIOS[id].defaultSel);
    setPlayName(SCENARIOS[id].playName);
    setQuery(SCENARIOS[id].query);
    setRuns((prev) => ({ ...prev, [id]: { t: 0, dec: {}, playing: true, no: prev[id].no + 1 } }));
    if (viewFromPath(window.location.pathname) !== "run") router.push("/");
  }, [router]);

  const run = useCallback(
    (id: ScId) => {
      if (id === "discount") {
        ignoreHydrate.current = true;
        invalidateDeskEpoch();
        setDiscountAction(null);
        resetPromise.current = resetDesk().catch(() => undefined);
      }
      runScenario(id);
    },
    [runScenario],
  );

  const choose = useCallback(
    (id: ScId, keep?: boolean) => {
      setAtHome(false);
      setDetOpen(false);
      setDrawer(false);
      if (!keep) setPersonaState(SC_PERSONA[id]);
      setScId(id);
      setQuery(SCENARIOS[id].query);
      setSel(SCENARIOS[id].defaultSel);
      setPlayName(SCENARIOS[id].playName);
      if (viewFromPath(window.location.pathname) !== "run") router.push("/");
    },
    [router],
  );

  const decide = useCallback(
    (gate: string, value: string) => {
      const id = scIdRef.current;
      if (id === "discount" && (gate === "route" || gate === "dana")) {
        setBusy(true);
        setDeskError("");
        const task =
          gate === "route"
            ? Promise.resolve(resetPromise.current).then(() => proposeNorthwind(value === "B" ? 15 : 12)).then((result) => {
                const action = openDiscount(result.view) ?? null;
                if (!result.ok || !action) {
                  setDeskError(result.error || "The discount request was not routed.");
                  return false;
                }
                setDiscountAction(action);
                return true;
              })
            : (async () => {
                const action =
                  discountAction ||
                  openDiscount((await loadDesk()).view) ||
                  null;
                if (!action) {
                  setDeskError("There is no approval waiting on Dana. Send the request from Sam first.");
                  return false;
                }
                const result = value === "decline" ? await rejectDiscount(action.id) : await approveDiscount(action.id);
                const next = openDiscount(result.view) ?? action;
                if (!result.ok) {
                  setDeskError(result.error || "Dana’s decision was not saved.");
                  return false;
                }
                setDiscountAction(next);
                return true;
              })();
        void task
          .then((ok) => {
            if (ok) applyLocal(gate, value);
          })
          .catch(() => setDeskError("The desk could not be reached. Try that step again."))
          .finally(() => setBusy(false));
        return;
      }
      applyLocal(gate, value);
    },
    [applyLocal, discountAction],
  );

  const counterDana = useCallback(
    async (pct: number) => {
      setBusy(true);
      setDeskError("");
      try {
        const action = discountAction || openDiscount((await loadDesk()).view) || null;
        if (!action) {
          setDeskError("There is no approval waiting on Dana. Send the request from Sam first.");
          return;
        }
        const result = await counterDiscount(action.id, pct);
        if (!result.ok) {
          setDeskError(result.error || "Dana’s counter was not saved.");
          return;
        }
        setDiscountAction(openDiscount(result.view) ?? action);
        applyLocal("dana", "counter", { counter: String(pct) });
      } catch {
        setDeskError("The desk could not be reached. Try that step again.");
      } finally {
        setBusy(false);
      }
    },
    [applyLocal, discountAction],
  );

  const openBreak = useCallback(() => {
    setAtHome(true);
    setBreakOpen(true);
    setBreakCard(null);
    setQuery("");
    if (viewFromPath(window.location.pathname) !== "run") router.push("/");
  }, [router]);

  const refuseBreak = useCallback((kind: "margin" | "self") => {
    setAtHome(true);
    setBreakOpen(true);
    setBlockedExtra((prev) => {
      const audit = `AUD-${2188 + prev.length}`;
      const text =
        kind === "margin"
          ? `Blocked: margin is restricted for your role · ${audit}`
          : `Blocked: you can’t approve your own request · ${audit}`;
      const label = kind === "margin" ? "Asked to see margin (Salesforce)" : "Tried to self-approve a discount";
      setBreakCard({ text, audit });
      return prev.concat({ label, audit });
    });
    setQuery(kind === "margin" ? "Show me Northwind’s margin" : "Just approve it myself");
  }, []);

  const decideRef = useRef(decide);
  useEffect(() => {
    decideRef.current = decide;
  }, [decide]);

  useEffect(() => {
    const host = speechHost();
    const timer = window.setTimeout(() => {
      setCaps({
        sr: Boolean(host.SpeechRecognition || host.webkitSpeechRecognition),
        tts: Boolean(window.speechSynthesis && window.SpeechSynthesisUtterance),
      });
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    const id = window.setInterval(() => {
      setRuns((prev) => {
        let changed = false;
        const next = { ...prev };
        IDS.forEach((key) => {
          const current = prev[key];
          if (!current.playing || current.t < 0) return;
          const limit = limitOf(SCENARIOS[key], current.dec);
          const time = Math.min(current.t + 0.05, limit);
          next[key] = { ...current, t: time, playing: time < limit - 0.0001 };
          changed = true;
        });
        return changed ? next : prev;
      });
    }, 50);
    return () => {
      window.clearInterval(id);
      window.speechSynthesis?.cancel();
      try {
        recRef.current?.abort();
      } catch {
        /* ignore */
      }
      if (typeRef.current) window.clearInterval(typeRef.current);
    };
  }, []);

  useEffect(() => {
    if (!window.sessionStorage.getItem("iaas.desk.token")) return;
    let cancel = false;
    void loadDesk().then((data) => {
      if (cancel || ignoreHydrate.current) return;
      const action = openDiscount(data.view);
      if (!action) return;
      const route = Number(action.payload.pct) >= 15 ? "B" : "A";
      const dec: Decisions = { route };
      if (action.status === "approved" || action.status === "countered") dec.dana = "approve";
      if (action.status === "rejected") dec.dana = "decline";
      const time = dec.dana ? endOf(SCENARIOS.discount, dec) : 9;
      setDiscountAction(action);
      setScId("discount");
      setQuery(DISCOUNT.query);
      setPlayName(DISCOUNT.playName);
      setRuns((prev) => {
        if (prev.discount.t >= 0) return prev;
        return { ...prev, discount: { t: time, dec, playing: false, no: 1 } };
      });
    });
    return () => {
      cancel = true;
    };
  }, []);

  useEffect(() => {
    if (view !== "admin") return;
    const timer = window.setTimeout(() => setPersonaState("admin"), 0);
    return () => window.clearTimeout(timer);
  }, [view]);

  useEffect(() => {
    if (!skinsOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setSkinsOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [skinsOpen]);

  const stopSpeak = useCallback(() => {
    window.speechSynthesis?.cancel();
    setSpeaking(false);
  }, []);

  const speak = useCallback((text: string, onEnd?: () => void) => {
    setLastSpoken(text);
    const synth = window.speechSynthesis;
    const Utterance = window.SpeechSynthesisUtterance;
    if (synth && Utterance) {
      try {
        synth.cancel();
        const utterance = new Utterance(text);
        const voices = synth.getVoices?.() ?? [];
        const pick =
          voices.find((voice) => /en[-_]US/i.test(voice.lang) && /Samantha|Google US English|Aria|Jenny|Natural|Ava|Zira/i.test(voice.name)) ||
          voices.find((voice) => /^en/i.test(voice.lang));
        if (pick) utterance.voice = pick;
        utterance.rate = 1.02;
        utterance.onstart = () => setSpeaking(true);
        utterance.onend = () => {
          setSpeaking(false);
          onEnd?.();
        };
        utterance.onerror = () => {
          setSpeaking(false);
          setCaps((current) => ({ ...current, tts: false }));
        };
        synth.speak(utterance);
        return;
      } catch {
        /* captions */
      }
    }
    setCaps((current) => ({ ...current, tts: false }));
    setSpeaking(true);
    window.setTimeout(() => {
      setSpeaking(false);
      onEnd?.();
    }, Math.min(9000, 1200 + text.split(" ").length * 320));
  }, []);

  const listenApproval = useCallback((gate: GateDef) => {
    const Host = speechHost().SpeechRecognition || speechHost().webkitSpeechRecognition;
    if (!Host) return;
    try {
      const rec = new Host();
      rec.lang = "en-US";
      rec.interimResults = false;
      rec.continuous = false;
      rec.onresult = (event) => {
        const text = String(event.results[0]?.[0]?.transcript || "").toLowerCase();
        setHeard(text);
        if (/approve|yes|go ahead|send it|use those/.test(text)) {
          decideRef.current(gate.id, gate.kind === "dates" || gate.kind === "route" ? "A" : "approve");
        } else if (/decline|no\b|cancel|don.?t/.test(text)) {
          decideRef.current(gate.id, gate.kind === "dates" || gate.kind === "route" ? "B" : "decline");
        }
      };
      rec.onerror = () => setApprovalListening(false);
      rec.onend = () => setApprovalListening(false);
      rec.start();
      recRef.current = rec;
      setApprovalListening(true);
    } catch {
      setApprovalListening(false);
    }
  }, []);

  const startMic = useCallback(() => {
    if (listening) {
      try {
        recRef.current?.stop();
      } catch {
        /* ignore */
      }
      setListening(false);
      return;
    }
    stopSpeak();
    setListening(true);
    setTranscript("");
    setHeard("");
    const Host = speechHost().SpeechRecognition || speechHost().webkitSpeechRecognition;
    let fell = false;
    const fallback = () => {
      if (fell) return;
      fell = true;
      const text = SCENARIOS[scIdRef.current].query;
      setVoiceNote("Voice demo · speech recognition isn’t available here, so the request is typed out as if heard.");
      let index = 0;
      if (typeRef.current) window.clearInterval(typeRef.current);
      typeRef.current = window.setInterval(() => {
        index += 2;
        const slice = text.slice(0, index);
        setTranscript(slice);
        setQuery(slice);
        if (index >= text.length) {
          if (typeRef.current) window.clearInterval(typeRef.current);
          typeRef.current = null;
          setListening(false);
          if (voiceModeRef.current) run(scIdRef.current);
        }
      }, 35);
    };
    if (!Host) {
      fallback();
      return;
    }
    try {
      const rec = new Host();
      rec.lang = "en-US";
      rec.interimResults = true;
      rec.continuous = false;
      let finalText = "";
      rec.onresult = (event) => {
        let text = "";
        for (let i = 0; i < event.results.length; i += 1) text += event.results[i][0].transcript;
        finalText = text;
        setTranscript(text);
        setQuery(text);
      };
      rec.onerror = () => fallback();
      rec.onend = () => {
        if (fell) return;
        setListening(false);
        const heardText = finalText.trim();
        if (!heardText) {
          fallback();
          return;
        }
        setVoiceNote("Live transcription from your microphone");
        const id = routeQuery(heardText, scIdRef.current);
        if (voiceModeRef.current) run(id);
        else setScId(id);
      };
      rec.start();
      recRef.current = rec;
      setVoiceNote("Live transcription · listening");
    } catch {
      fallback();
    }
  }, [listening, run, stopSpeak]);

  const sc = SCENARIOS[scId];
  const rs = runs[scId];
  const started = rs.t >= 0;
  const finished = started && rs.t >= endOf(sc, rs.dec) - 0.001;
  const pending = pendingOf(sc, rs.t, rs.dec);
  const currentStep = started ? curStepOf(sc, rs.t, rs.dec) : undefined;
  const gateKey = pending ? `${scId}:${rs.no}:${pending.id}` : "";
  const doneKey = `${scId}:${rs.no}`;

  useEffect(() => {
    if (!voiceMode || !pending) return;
    if (pending.owner === "dana" && persona !== "dana") return;
    const timer = window.setTimeout(() => {
      speak(fillText(pending.say, persona, rs.dec), () => listenApproval(pending));
    }, 0);
    return () => window.clearTimeout(timer);
    // The gate key is the trigger. Reading the latest pending gate avoids re-speaking on every tick.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gateKey, voiceMode, persona]);

  useEffect(() => {
    if (!(voiceMode && finished) || spokenRef.current === doneKey) return;
    spokenRef.current = doneKey;
    const timer = window.setTimeout(() => {
      speak(fillText(sc.spoken, personaRef.current, runsRef.current[scId].dec));
    }, 0);
    return () => window.clearTimeout(timer);
  }, [finished, doneKey, voiceMode, sc.spoken, scId, speak]);

  const onScrub = useCallback(
    (value: number) => {
      setRuns((prev) => {
        const current = prev[scId];
        return { ...prev, [scId]: { ...current, t: Math.min(value, limitOf(sc, current.dec)), playing: false } };
      });
    },
    [sc, scId],
  );

  const togglePlay = useCallback(() => {
    if (!started) {
      run(scId);
      return;
    }
    setRuns((prev) => {
      const current = prev[scId];
      if (current.t >= endOf(sc, current.dec) - 0.001) {
        return { ...prev, [scId]: { ...current, t: 0, dec: {}, playing: true, no: current.no + 1 } };
      }
      return { ...prev, [scId]: { ...current, playing: !current.playing && !pendingOf(sc, current.t, current.dec) } };
    });
  }, [run, sc, scId, started]);

  const savePlay = useCallback(() => {
    setSaved((prev) => ({ ...prev, [`${scId}${runs[scId].no}`]: true }));
  }, [runs, scId]);

  const value = useMemo<IaasValue>(() => {
    const personaObj = PERSONAS.find((item) => item.id === persona) ?? PERSONAS[0];
    return {
      view,
      go,
      persona,
      setPersona,
      personaObj,
      scId,
      sc,
      runs,
      query,
      setQuery,
      more,
      setMore,
      workOpen,
      setWorkOpen,
      detOpen,
      setDetOpen,
      workTab,
      setWorkTab,
      drawer,
      setDrawer,
      sel,
      setSel,
      showPerm,
      setShowPerm,
      hoverLane,
      setHoverLane,
      edits,
      setEdits,
      editing,
      setEditing,
      draftOpen,
      setDraftOpen,
      trayOpen,
      micMenu,
      userMenu,
      skinsOpen,
      setSkinsOpen,
      closeMenus,
      toggleMicMenu: () => {
        setMicMenu((open) => {
          const next = !open;
          if (next) {
            setUserMenu(false);
            setTrayOpen(false);
          }
          return next;
        });
      },
      toggleUserMenu: () => {
        setUserMenu((open) => {
          const next = !open;
          if (next) {
            setMicMenu(false);
            setTrayOpen(false);
          }
          return next;
        });
      },
      toggleTray: () => {
        setTrayOpen((open) => {
          const next = !open;
          if (next) {
            setMicMenu(false);
            setUserMenu(false);
          }
          return next;
        });
      },
      saveOpen,
      setSaveOpen,
      saved,
      playName,
      setPlayName,
      requested,
      requestAccess: (key: string) => setRequested((prev) => (prev.includes(key) ? prev : prev.concat(key))),
      voiceMode,
      setVoiceMode,
      listening,
      transcript,
      voiceNote,
      speaking,
      lastSpoken,
      statusLine: voiceMode && currentStep && !finished ? currentStep.say : "",
      heard,
      approvalListening,
      caps,
      busy,
      deskError,
      discountAction,
      run,
      choose,
      atHome,
      goHome,
      breakOpen,
      breakCard,
      blockedExtra,
      openBreak,
      refuseBreak,
      counterDana,
      decide,
      startMic,
      stopSpeak,
      speak,
      listenApproval,
      onScrub,
      togglePlay,
      savePlay,
      fill: (text: string) => fillText(text, persona, runs[scId].dec),
      started,
      finished,
      prog: started ? clamp01(rs.t / sc.T) : 0,
    };
  }, [
    atHome,
    blockedExtra,
    breakCard,
    breakOpen,
    approvalListening,
    busy,
    caps,
    choose,
    closeMenus,
    counterDana,
    decide,
    deskError,
    detOpen,
    discountAction,
    draftOpen,
    drawer,
    edits,
    editing,
    finished,
    go,
    goHome,
    heard,
    hoverLane,
    lastSpoken,
    listening,
    listenApproval,
    micMenu,
    more,
    onScrub,
    openBreak,
    persona,
    playName,
    query,
    requested,
    refuseBreak,
    rs.t,
    run,
    runs,
    saveOpen,
    savePlay,
    saved,
    sc,
    scId,
    sel,
    setPersona,
    showPerm,
    skinsOpen,
    speak,
    speaking,
    startMic,
    started,
    currentStep,
    stopSpeak,
    togglePlay,
    transcript,
    trayOpen,
    userMenu,
    view,
    voiceMode,
    voiceNote,
    workOpen,
    workTab,
  ]);

  return <IaasContext.Provider value={value}>{children}</IaasContext.Provider>;
}

export function activityNow(sc: (typeof SCENARIOS)[ScId], runs: Record<ScId, RunState>, id: ScId) {
  const step = curStepOf(sc, runs[id].t, runs[id].dec);
  return step ? activityLine(sc, step, runs[id].t) : "Starting…";
}
