"use client";

import { useEffect, useState } from "react";
import { appsApiBase } from "@/lib/api";
import { cyberBaseFromHost } from "@/lib/cybersync/paths";

const TOKEN_KEY = "cybersync_session";

export function getCsToken() {
  if (typeof window === "undefined") return "";
  return localStorage.getItem(TOKEN_KEY) || "";
}

export function setCsToken(token: string) {
  if (typeof window === "undefined") return;
  localStorage.setItem(TOKEN_KEY, token);
}

export function clearCsToken() {
  if (typeof window === "undefined") return;
  localStorage.removeItem(TOKEN_KEY);
}

/** Host-aware CyberSync path base (`""` on cyber.syncpedia.in, `/cyber` elsewhere). */
export function useCyberBase() {
  const [base, setBase] = useState("/cyber");
  useEffect(() => {
    setBase(cyberBaseFromHost(window.location.hostname));
  }, []);
  return base;
}

export async function csFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const headers = new Headers(init?.headers || {});
  headers.set("Accept", "application/json");
  if (init?.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  const token = getCsToken();
  if (token && !headers.has("Authorization")) {
    headers.set("Authorization", `Bearer ${token}`);
  }
  const res = await fetch(`${appsApiBase()}${path}`, { ...init, headers, cache: "no-store" });
  const data = (await res.json().catch(() => ({}))) as T & { error?: string; ok?: boolean };
  if (!res.ok) {
    throw new Error(data.error || "Something went wrong. Please try again.");
  }
  return data;
}
