import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { AdminCoinLabel, AdminPriceLabel } from "@/components/price-coin-badges";
import {
  listInternshipPostings, createInternshipPosting, deleteInternshipPosting,
  listCommunities, type DbInternshipPosting,
} from "@/lib/communities.functions";

export const Route = createFileRoute("/admin/internship-postings")({
  component: AdminInternshipPostings,
});

function AdminInternshipPostings() {
  const qc = useQueryClient();
  const list = useServerFn(listInternshipPostings);
  const listCom = useServerFn(listCommunities);
  const create = useServerFn(createInternshipPosting);
  const del = useServerFn(deleteInternshipPosting);

  const q = useQuery({ queryKey: ["admin", "internship-postings"], queryFn: () => list(), refetchInterval: 10_000 });
  const qCom = useQuery({ queryKey: ["admin", "communities"], queryFn: () => listCom() });
  const invalidate = () => qc.invalidateQueries({ queryKey: ["admin", "internship-postings"] });
  const mCreate = useMutation({ mutationFn: create, onSuccess: invalidate });
  const mDelete = useMutation({ mutationFn: del, onSuccess: invalidate });

  const approvedCom = (qCom.data ?? []).filter((c) => c.status === "approved");
  const [role, setRole] = useState("");
  const [company, setCompany] = useState("");
  const [slug, setSlug] = useState("");
  const [desc, setDesc] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [location, setLocation] = useState("");
  const [mode, setMode] = useState("Remote");
  const [duration, setDuration] = useState("");
  const [stipend, setStipend] = useState("0");
  const [coins, setCoins] = useState("0");

  return (
    <div>
      <header>
        <p className="text-[11px] uppercase tracking-[0.18em] text-ink-muted">Job postings</p>
        <h1 className="mt-1 font-serif text-[34px] leading-[1.05] tracking-tight">Manage internships</h1>
        <p className="mt-2 max-w-xl text-[13px] leading-relaxed text-ink-muted">
          The student app Jobs tab shows only roles from the website Admin Jobs board
          (api.syncpedia.in). Seed / fake local listings are not shown.
        </p>
      </header>

      <section className="mt-8 rounded-2xl border border-hairline p-5">
        <h2 className="text-[13px] font-medium uppercase tracking-[0.14em] text-ink-muted">Add internship</h2>
        <form
          className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (!role.trim()) return;
            mCreate.mutate(
              { data: {
                role, company, communitySlug: slug || undefined, description: desc, imageUrl,
                location, mode, duration,
                stipend: Number(stipend) || 0, coins: Number(coins) || 0,
              } },
              { onSuccess: () => {
                setRole(""); setCompany(""); setDesc(""); setImageUrl("");
                setLocation(""); setDuration(""); setStipend("0"); setCoins("0");
              } },
            );
          }}
        >
          <input value={role} onChange={(e) => setRole(e.target.value)} placeholder="Role"
                 className="rounded-lg border border-hairline bg-background px-3 py-2 text-[13.5px]" />
          <input value={company} onChange={(e) => setCompany(e.target.value)} placeholder="Company"
                 className="rounded-lg border border-hairline bg-background px-3 py-2 text-[13.5px]" />
          <select value={slug} onChange={(e) => setSlug(e.target.value)}
                  className="rounded-lg border border-hairline bg-background px-3 py-2 text-[13.5px]">
            <option value="">Community (optional)…</option>
            {approvedCom.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
          </select>
          <input value={imageUrl} onChange={(e) => setImageUrl(e.target.value)} placeholder="Image URL"
                 className="rounded-lg border border-hairline bg-background px-3 py-2 text-[13.5px]" />
          <input value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Location"
                 className="rounded-lg border border-hairline bg-background px-3 py-2 text-[13.5px]" />
          <select value={mode} onChange={(e) => setMode(e.target.value)}
                  className="rounded-lg border border-hairline bg-background px-3 py-2 text-[13.5px]">
            <option>Remote</option><option>Hybrid</option><option>On-site</option>
          </select>
          <input value={duration} onChange={(e) => setDuration(e.target.value)} placeholder="Duration (e.g. 12 weeks)"
                 className="rounded-lg border border-hairline bg-background px-3 py-2 text-[13.5px]" />
          <label className="flex flex-col gap-1">
            <AdminPriceLabel kind="internship" />
            <input type="number" min={0} value={stipend} onChange={(e) => setStipend(e.target.value)}
                   className="rounded-lg border border-hairline bg-background px-3 py-2 text-[13.5px]" />
          </label>
          <label className="flex flex-col gap-1">
            <AdminCoinLabel kind="internship" />
            <input type="number" min={0} value={coins} onChange={(e) => setCoins(e.target.value)}
                   className="rounded-lg border border-hairline bg-background px-3 py-2 text-[13.5px]" />
          </label>
          <input value={desc} onChange={(e) => setDesc(e.target.value)} placeholder="Description"
                 className="md:col-span-2 rounded-lg border border-hairline bg-background px-3 py-2 text-[13.5px]" />
          <button type="submit"
                  className="inline-flex w-fit items-center gap-1.5 rounded-lg bg-foreground px-4 py-2 text-[13px] text-background">
            <Plus className="h-4 w-4" /> Add internship
          </button>
        </form>
      </section>

      <section className="mt-6 rounded-2xl border border-hairline">
        <header className="border-b border-hairline px-5 py-3">
          <h2 className="text-[13px] font-medium uppercase tracking-[0.14em] text-ink-muted">
            All postings ({q.data?.length ?? 0})
          </h2>
        </header>
        <ul className="divide-y divide-hairline">
          {(q.data ?? []).length === 0 && (
            <li className="px-5 py-6 text-[13px] text-ink-muted">{q.isLoading ? "Loading…" : "No internships yet."}</li>
          )}
          {(q.data ?? []).map((i: DbInternshipPosting) => (
            <li key={i.id} className="flex items-center gap-3 px-5 py-3">
              {i.image_url ? (
                <img src={i.image_url} alt="" className="h-10 w-10 rounded-lg object-cover" />
              ) : <div className="h-10 w-10 rounded-lg bg-surface" />}
              <div className="flex-1 min-w-0">
                <p className="text-[13.5px] font-medium truncate">{i.role} · {i.company}</p>
                <p className="text-[11px] text-ink-muted truncate">
                  {i.source === "website" ? "Website Jobs · " : ""}
                  {i.mode} · {i.location || "—"} · ₹{i.stipend}/mo · +{i.coins} coins
                </p>
              </div>
              {i.source === "website" ? (
                <span className="shrink-0 rounded-full border border-hairline px-2.5 py-1 text-[11px] text-ink-muted">
                  Website admin
                </span>
              ) : (
                <button onClick={() => mDelete.mutate({ data: { id: i.id } })}
                        className="rounded-md border border-hairline p-1.5 text-red-600 hover:bg-surface">
                  <Trash2 className="h-4 w-4" />
                </button>
              )}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
