"use client";

import { createContext, useContext, useEffect, useState } from "react";

const STORAGE_KEY = "explore-funaab-tickets";

const TicketsContext = createContext(null);

function readJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function ticketCode() {
  return `EF-${Math.random().toString(36).slice(2, 6).toUpperCase()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
}

export function TicketsProvider({ children }) {
  const [tickets, setTickets] = useState(undefined);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setTickets(readJSON(STORAGE_KEY, []));
  }, []);

  const list = tickets ?? [];

  function getTicket(event) {
    const existing = list.find((t) => t.eventId === event.id);
    if (existing) return existing; // already have one — don't duplicate

    const ticket = {
      id: `tk-${Date.now()}`,
      eventId: event.id,
      title: event.title,
      date: event.date ?? `${event.day} ${event.month}`,
      venue: event.venue,
      price: event.price,
      code: ticketCode(),
      issuedAt: "Just now",
    };
    const next = [ticket, ...list];
    setTickets(next);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    return ticket;
  }

  function hasTicket(eventId) {
    return list.some((t) => t.eventId === eventId);
  }

  return (
    <TicketsContext.Provider value={{ tickets: list, getTicket, hasTicket }}>
      {children}
    </TicketsContext.Provider>
  );
}

export function useTickets() {
  const ctx = useContext(TicketsContext);
  if (!ctx) throw new Error("useTickets must be used within TicketsProvider");
  return ctx;
}
