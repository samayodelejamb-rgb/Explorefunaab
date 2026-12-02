"use client";

import { FEATURES } from "@/lib/features";
import { ComingSoonPage } from "@/components/coming-soon";
import { useState } from "react";
import { Users, Users2 } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { PageHeader } from "@/components/page-header";
import { ImagePlaceholder } from "@/components/image-placeholder";
import { communities as initialCommunities } from "@/lib/mock-data";

const CATEGORIES = ["All", "Department", "Club", "Hall"];
const TONES = ["brand", "amber", "violet", "rose"];

function CommunitiesPageContent() {
  const [category, setCategory] = useState("All");
  const [communities, setCommunities] = useState(initialCommunities);

  const visible =
    category === "All" ? communities : communities.filter((c) => c.category === category);

  function toggleJoin(id) {
    setCommunities((prev) =>
      prev.map((c) => (c.id === id ? { ...c, joined: !c.joined } : c))
    );
  }

  return (
    <AppShell>
      <PageHeader title="Communities" subtitle="Department groups, hall pages, and student clubs" />

      <div className="p-4 lg:p-6">
        <div className="scroll-row mb-5 flex gap-2 overflow-x-auto pb-1">
          {CATEGORIES.map((c) => (
            <button
              key={c}
              onClick={() => setCategory(c)}
              className={`shrink-0 rounded-full border px-3 py-1.5 text-xs font-medium transition ${
                category === c
                  ? "border-brand-600 bg-brand-600 text-white"
                  : "border-line bg-surface text-ink-soft hover:border-brand-300"
              }`}
            >
              {c}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {visible.map((c, i) => (
            <div
              key={c.id}
              className="flex flex-col overflow-hidden rounded-2xl border border-line bg-surface"
            >
              <ImagePlaceholder icon={Users} tone={TONES[i % TONES.length]} className="h-24 w-full" />
              <div className="flex flex-1 flex-col gap-2 p-4">
                <div>
                  <p className="text-xs font-medium text-brand-600">{c.category}</p>
                  <h3 className="text-sm font-semibold text-ink">{c.name}</h3>
                </div>
                <p className="text-sm text-ink-soft">{c.description}</p>
                <p className="flex items-center gap-1 text-xs text-ink-faint">
                  <Users2 className="h-3.5 w-3.5" /> {c.members.toLocaleString()} members
                </p>

                <button
                  onClick={() => toggleJoin(c.id)}
                  className={`mt-auto w-full rounded-lg py-1.5 text-xs font-semibold transition ${
                    c.joined
                      ? "border border-line text-ink-soft hover:border-red-300 hover:text-red-600"
                      : "bg-brand-600 text-white hover:bg-brand-700"
                  }`}
                >
                  {c.joined ? "Joined" : "Join"}
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </AppShell>
  );
}

export default function CommunitiesPage() {
  if (!FEATURES.communities) {
    return (
      <ComingSoonPage
        shell={AppShell}
        title="Communities"
        message="Groups and discussions are on the way. For now, use Events and Academics to stay connected."
      />
    );
  }
  return <CommunitiesPageContent />;
}
