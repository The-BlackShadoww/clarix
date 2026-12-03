"use client";

import React, { useMemo } from "react";
import { ChevronRight, X } from "lucide-react";
import type { Person, RelationType } from "@/types";
import { RELATION_TYPES, RELATION_TYPE_ORDER } from "@/constants";
import { connectedGroups, type Edge } from "@/lib/graph";
import { Dialog } from "./primitives";
import { PersonDot } from "./Overlays";

type Props = {
  open: boolean;
  onClose: () => void;
  persons: Person[];
  edges: Edge[];
  /** Select and zoom to one person. */
  onPerson: (id: number) => void;
  /** Frame a group of people on the board. */
  onGroup: (ids: number[]) => void;
};

const SectionTitle = ({ children, hint }: { children: React.ReactNode; hint?: React.ReactNode }) => (
  <div className="flex items-baseline justify-between px-1 pb-1.5 pt-4">
    <h3 className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-[#a5a8b5]">{children}</h3>
    {hint && <span className="text-[12px] text-[#8a8fa3]">{hint}</span>}
  </div>
);

const Stat = ({ value, label }: { value: React.ReactNode; label: string }) => (
  <div className="rounded-xl border border-[#eef0f4] bg-[#fafbfc] px-3 py-2.5">
    <div className="text-[20px] font-semibold tracking-[-0.5px] text-[#1c1c1e]">{value}</div>
    <div className="text-[12px] text-[#6b7083]">{label}</div>
  </div>
);

const Row = ({ onClick, children }: { onClick: () => void; children: React.ReactNode }) => (
  <button
    type="button"
    onClick={onClick}
    className="group flex w-full items-center gap-3 rounded-lg px-2 py-1.5 text-left text-[13.5px] text-[#1c1c1e] hover:bg-[#f3f4f8]"
  >
    {children}
    <ChevronRight className="size-4 shrink-0 text-[#c7cad5] group-hover:text-[#8a8fa3]" />
  </button>
);

/**
 * Board insights: a read-only summary of the network — who is most connected,
 * who has no relationships yet, how many separate groups exist and the mix of
 * relationship types. Clicking a row jumps to that person or group.
 */
export const InsightsDialog: React.FC<Props> = ({ open, onClose, persons, edges, onPerson, onGroup }) => {
  const data = useMemo(() => {
    if (!open) return null;
    const byId = new Map(persons.map((p) => [p.id, p]));
    const degree = new Map(persons.map((p) => [p.id, 0]));
    const types = { family: 0, work: 0, friend: 0, other: 0 } as Record<RelationType, number>;
    for (const e of edges) {
      degree.set(e.source, (degree.get(e.source) ?? 0) + 1);
      degree.set(e.target, (degree.get(e.target) ?? 0) + 1);
      types[e.type]++;
    }
    const ranked = persons
      .filter((p) => (degree.get(p.id) ?? 0) > 0)
      .sort((a, b) => degree.get(b.id)! - degree.get(a.id)! || a.name.localeCompare(b.name));
    const unconnected = persons.filter((p) => degree.get(p.id) === 0);
    const groups = connectedGroups(persons, edges).filter((g) => g.length > 1);
    const ages = persons.map((p) => p.age).filter((a) => a > 0);
    return {
      byId,
      degree,
      types,
      top: ranked.slice(0, 5),
      unconnected,
      groups,
      avgLinks: persons.length ? (edges.length * 2) / persons.length : 0,
      avgAge: ages.length ? Math.round(ages.reduce((s, a) => s + a, 0) / ages.length) : null,
    };
  }, [open, persons, edges]);

  const pick = (fn: () => void) => {
    onClose();
    fn();
  };

  return (
    <Dialog open={open} onClose={onClose} className="max-w-[560px]">
      <div className="flex items-start justify-between px-5 pb-1 pt-5">
        <div>
          <h2 className="text-[20px] font-semibold tracking-[-0.5px] text-[#1c1c1e]">Board insights</h2>
          <p className="mt-0.5 text-[13.5px] text-[#6b7083]">A quick read of your network. Click anyone to jump to them.</p>
        </div>
        <button type="button" aria-label="Close" onClick={onClose} className="flex size-8 items-center justify-center rounded-md text-[#6b7083] hover:bg-[#f3f4f8]">
          <X className="size-4" />
        </button>
      </div>

      {data && persons.length === 0 && (
        <div className="px-5 pb-8 pt-6 text-center text-[13.5px] text-[#8a8fa3]">Add some people to see insights.</div>
      )}

      {data && persons.length > 0 && (
        <div className="px-4 pb-5">
          <div className="grid grid-cols-2 gap-2 pt-3 sm:grid-cols-4">
            <Stat value={persons.length} label="People" />
            <Stat value={edges.length} label="Relationships" />
            <Stat value={data.groups.length + data.unconnected.length} label={data.groups.length + data.unconnected.length === 1 ? "Group" : "Groups"} />
            <Stat value={data.avgLinks.toFixed(1)} label="Links / person" />
          </div>

          {edges.length > 0 && (
            <>
              <SectionTitle hint={data.avgAge !== null ? `Average age ${data.avgAge}` : undefined}>Relationship mix</SectionTitle>
              <div className="flex h-2.5 overflow-hidden rounded-full bg-[#eef0f4]">
                {RELATION_TYPE_ORDER.map((t) =>
                  data.types[t] ? (
                    <div key={t} title={`${RELATION_TYPES[t].label}: ${data.types[t]}`} style={{ width: `${(data.types[t] / edges.length) * 100}%`, background: RELATION_TYPES[t].color }} />
                  ) : null,
                )}
              </div>
              <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 px-1 text-[12.5px] text-[#6b7083]">
                {RELATION_TYPE_ORDER.map((t) => (
                  <span key={t} className="flex items-center gap-1.5">
                    <span className="size-2 rounded-full" style={{ background: RELATION_TYPES[t].color }} />
                    {RELATION_TYPES[t].label}
                    <b className="font-semibold text-[#1c1c1e]">{data.types[t]}</b>
                  </span>
                ))}
              </div>
            </>
          )}

          {data.top.length > 0 && (
            <>
              <SectionTitle>Most connected</SectionTitle>
              {data.top.map((p, i) => (
                <Row key={p.id} onClick={() => pick(() => onPerson(p.id))}>
                  <span className="w-4 shrink-0 text-right text-[12px] font-semibold text-[#a5a8b5]">{i + 1}</span>
                  <PersonDot person={p} size={26} />
                  <span className="min-w-0 flex-1 truncate font-medium">
                    {p.name}
                    {p.role && <span className="ml-1.5 font-normal text-[#8a8fa3]">{p.role}</span>}
                  </span>
                  <span className="shrink-0 text-[12.5px] text-[#6b7083]">
                    {data.degree.get(p.id)} {data.degree.get(p.id) === 1 ? "link" : "links"}
                  </span>
                </Row>
              ))}
            </>
          )}

          {data.groups.length > 1 && (
            <>
              <SectionTitle hint="Not linked to each other">Separate groups</SectionTitle>
              {data.groups.slice(0, 6).map((g) => {
                const members = g.map((id) => data.byId.get(id)!).filter(Boolean);
                const lead = [...members].sort((a, b) => data.degree.get(b.id)! - data.degree.get(a.id)!)[0];
                return (
                  <Row key={g.join("-")} onClick={() => pick(() => onGroup(g))}>
                    <span className="flex shrink-0 -space-x-2">
                      {members.slice(0, 4).map((p) => (
                        <span key={p.id} className="rounded-full ring-2 ring-white">
                          <PersonDot person={p} size={24} />
                        </span>
                      ))}
                    </span>
                    <span className="min-w-0 flex-1 truncate">
                      <span className="font-medium">{lead.name}</span>
                      <span className="text-[#8a8fa3]">’s group</span>
                    </span>
                    <span className="shrink-0 text-[12.5px] text-[#6b7083]">{g.length} people</span>
                  </Row>
                );
              })}
            </>
          )}

          <SectionTitle hint={data.unconnected.length ? `${data.unconnected.length}` : undefined}>No relationships yet</SectionTitle>
          {data.unconnected.length === 0 ? (
            <p className="px-1 text-[13px] text-[#00a46a]">Everyone is connected to someone.</p>
          ) : (
            data.unconnected.slice(0, 8).map((p) => (
              <Row key={p.id} onClick={() => pick(() => onPerson(p.id))}>
                <PersonDot person={p} size={26} />
                <span className="min-w-0 flex-1 truncate font-medium">{p.name}</span>
                <span className="shrink-0 text-[12.5px] text-[#8a8fa3]">Connect</span>
              </Row>
            ))
          )}
          {data.unconnected.length > 8 && (
            <p className="px-2 pt-1 text-[12.5px] text-[#8a8fa3]">and {data.unconnected.length - 8} more</p>
          )}
        </div>
      )}
    </Dialog>
  );
};
