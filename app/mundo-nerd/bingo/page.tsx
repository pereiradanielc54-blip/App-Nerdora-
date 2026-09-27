"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { onAuthStateChanged } from "firebase/auth";
import { auth } from "../../firebase";

const BINGO_ORIGIN = "https://raw.githack.com";
const BINGO_URL =
  "https://raw.githack.com/pereiradanielc54-blip/Nerdora-player/bingo-nerdora-v40-nerdora/bingo-nerdora/index.html?v=40&embed=nerdora";

type NerdoraProfile = {
  userId: string;
  username: string;
  publicName: string;
  photoUrl: string;
};

type NerdoraFriend = {
  userId: string;
  username: string;
  publicName: string;
  photoUrl: string;
};

type BridgeContext = {
  profile: NerdoraProfile;
  friends: NerdoraFriend[];
};

const absoluteUrl = (value?: string) => {
  if (!value) return "";
  try {
    return new URL(value, window.location.origin).href;
  } catch {
    return "";
  }
};

export default function NerdoraBingoHost() {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [bridgeContext, setBridgeContext] = useState<BridgeContext | null>(null);
  const [status, setStatus] = useState("Conectando ao seu perfil Nerdora...");

  const roomCode = useMemo(() => {
    if (typeof window === "undefined") return "";
    return (new URLSearchParams(window.location.search).get("room") || "")
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, "")
      .slice(0, 6);
  }, []);

  const iframeSrc = useMemo(
    () => BINGO_URL + (roomCode.length === 6 ? `&room=${encodeURIComponent(roomCode)}` : ""),
    [roomCode],
  );

  const goBack = useCallback(() => {
    const stored = sessionStorage.getItem("nerdora:bingo-return");
    const returnTo =
      stored?.startsWith("/") && !stored.startsWith("//")
        ? stored
        : "/mundo-nerd?tab=games";
    sessionStorage.removeItem("nerdora:bingo-return");
    window.location.replace(returnTo);
  }, []);

  const sendContext = useCallback(() => {
    if (!bridgeContext || !iframeRef.current?.contentWindow) return;
    iframeRef.current.contentWindow.postMessage(
      {
        type: "NERDORA_BINGO_CONTEXT",
        profile: bridgeContext.profile,
        friends: bridgeContext.friends,
      },
      BINGO_ORIGIN,
    );
  }, [bridgeContext]);

  useEffect(() => {
    let active = true;
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!active) return;
      if (!user) {
        sessionStorage.setItem(
          "nerdora:returnTo",
          window.location.pathname + window.location.search,
        );
        window.location.replace("/login");
        return;
      }

      try {
        setStatus("Sincronizando perfil e amigos...");
        const token = await user.getIdToken();
        const headers = { Authorization: `Bearer ${token}` };
        const [profileResponse, friendsResponse] = await Promise.all([
          fetch("/api/profile", { headers, cache: "no-store" }),
          fetch("/api/social?mode=friends", { headers, cache: "no-store" }),
        ]);
        const profileData: any = await profileResponse.json();
        const friendsData: any = await friendsResponse.json();
        if (!profileResponse.ok) throw new Error(profileData.error || "Perfil indisponível.");
        if (!friendsResponse.ok) throw new Error(friendsData.error || "Amigos indisponíveis.");

        const profile = profileData.profile || {};
        const context: BridgeContext = {
          profile: {
            userId: String(profile.userId || user.uid),
            username: String(profile.username || ""),
            publicName: String(
              profile.publicName ||
                user.displayName ||
                user.email?.split("@")[0] ||
                "Jogador Nerdora",
            ),
            photoUrl: absoluteUrl(profile.photoUrl || user.photoURL || ""),
          },
          friends: (Array.isArray(friendsData.people) ? friendsData.people : [])
            .filter((friend: any) => friend?.username)
            .slice(0, 80)
            .map((friend: any) => ({
              userId: String(friend.userId || ""),
              username: String(friend.username || ""),
              publicName: String(friend.publicName || friend.username || "Amigo"),
              photoUrl: absoluteUrl(friend.photoUrl || ""),
            })),
        };
        if (!active) return;
        setBridgeContext(context);
        setStatus("Perfil Nerdora conectado.");
      } catch (error) {
        if (!active) return;
        setStatus(
          error instanceof Error
            ? error.message
            : "Não foi possível sincronizar o perfil.",
        );
      }
    });
    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  useEffect(() => {
    const baseState = {
      ...(window.history.state ?? {}),
      nerdoraBingoBase: true,
    };
    window.history.replaceState(baseState, "", window.location.href);
    window.history.pushState(
      { ...baseState, nerdoraBingoGuard: true },
      "",
      window.location.href,
    );
    const handleBack = () => goBack();
    window.addEventListener("popstate", handleBack);
    return () => window.removeEventListener("popstate", handleBack);
  }, [goBack]);

  useEffect(() => {
    const handleMessage = async (event: MessageEvent) => {
      if (
        event.origin !== BINGO_ORIGIN ||
        event.source !== iframeRef.current?.contentWindow ||
        !event.data ||
        typeof event.data !== "object"
      )
        return;

      if (event.data.type === "NERDORA_BINGO_READY") {
        sendContext();
        return;
      }

      if (event.data.type === "NERDORA_BINGO_INVITE") {
        const username = String(event.data.username || "")
          .replace(/^@/, "")
          .toLowerCase()
          .replace(/[^a-z0-9._-]/g, "")
          .slice(0, 24);
        const room = String(event.data.roomCode || "")
          .toUpperCase()
          .replace(/[^A-Z0-9]/g, "")
          .slice(0, 6);
        if (!username || room.length !== 6) return;

        try {
          const token = await auth.currentUser?.getIdToken();
          if (!token) throw new Error("Sessão Nerdora indisponível.");
          const inviteUrl = `${window.location.origin}/mundo-nerd/bingo?room=${encodeURIComponent(room)}`;
          const sender = String(event.data.senderName || bridgeContext?.profile.publicName || "Um amigo").slice(0, 50);
          const roomName = String(event.data.roomName || "Sala Nerdora").slice(0, 50);
          const response = await fetch("/api/messages", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({
              username,
              content: `🎱 ${sender} te convidou para jogar Bingo Nerdora na sala "${roomName}" (código ${room}). Entre por aqui: ${inviteUrl}`,
            }),
          });
          const data: any = await response.json();
          if (!response.ok) throw new Error(data.error || "Não foi possível enviar o convite.");
          iframeRef.current?.contentWindow?.postMessage(
            { type: "NERDORA_BINGO_INVITE_RESULT", ok: true, username },
            BINGO_ORIGIN,
          );
        } catch (error) {
          iframeRef.current?.contentWindow?.postMessage(
            {
              type: "NERDORA_BINGO_INVITE_RESULT",
              ok: false,
              username,
              error:
                error instanceof Error
                  ? error.message
                  : "Não foi possível enviar o convite.",
            },
            BINGO_ORIGIN,
          );
        }
        return;
      }

      if (event.data.type === "NERDORA_BINGO_COPY_INVITE") {
        const room = String(event.data.roomCode || "")
          .toUpperCase()
          .replace(/[^A-Z0-9]/g, "")
          .slice(0, 6);
        let ok = false;
        if (room.length === 6) {
          const inviteUrl = `${window.location.origin}/mundo-nerd/bingo?room=${encodeURIComponent(room)}`;
          try {
            await navigator.clipboard.writeText(inviteUrl);
            ok = true;
          } catch {}
        }
        iframeRef.current?.contentWindow?.postMessage(
          { type: "NERDORA_BINGO_COPY_RESULT", ok },
          BINGO_ORIGIN,
        );
      }
    };

    window.addEventListener("message", handleMessage);
    return () => window.removeEventListener("message", handleMessage);
  }, [bridgeContext, sendContext]);

  useEffect(() => {
    if (bridgeContext) {
      const timer = window.setTimeout(sendContext, 250);
      return () => window.clearTimeout(timer);
    }
  }, [bridgeContext, sendContext]);

  return (
    <main
      style={{
        position: "fixed",
        inset: 0,
        width: "100%",
        height: "100%",
        overflow: "hidden",
        background: "#08030e",
        zIndex: 9999,
      }}
    >
      <button
        type="button"
        onClick={goBack}
        aria-label="Voltar ao Nerdora Games"
        style={{
          position: "fixed",
          zIndex: 10002,
          left: "max(10px, env(safe-area-inset-left))",
          top: "max(10px, env(safe-area-inset-top))",
          width: 42,
          height: 42,
          borderRadius: 14,
          border: "1px solid rgba(255,255,255,.18)",
          background: "rgba(12,6,20,.82)",
          color: "#fff",
          fontSize: 22,
          backdropFilter: "blur(12px)",
          cursor: "pointer",
        }}
      >
        ←
      </button>

      {!bridgeContext && (
        <div
          style={{
            position: "fixed",
            zIndex: 10001,
            left: "50%",
            top: "max(14px, env(safe-area-inset-top))",
            transform: "translateX(-50%)",
            maxWidth: "calc(100vw - 120px)",
            padding: "8px 12px",
            border: "1px solid rgba(167,139,250,.18)",
            borderRadius: 999,
            background: "rgba(12,6,20,.82)",
            color: "#c9bdd5",
            fontSize: 11,
            whiteSpace: "nowrap",
            overflow: "hidden",
            textOverflow: "ellipsis",
            backdropFilter: "blur(12px)",
          }}
        >
          {status}
        </div>
      )}

      <iframe
        ref={iframeRef}
        src={iframeSrc}
        title="Bingo Nerdora"
        allow="microphone; autoplay; fullscreen"
        allowFullScreen
        referrerPolicy="strict-origin-when-cross-origin"
        onLoad={sendContext}
        style={{
          display: "block",
          width: "100%",
          height: "100%",
          border: 0,
          background: "#08030e",
        }}
      />
    </main>
  );
}
