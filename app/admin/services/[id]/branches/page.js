"use client";
import { useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";

// Leaflet touches `window` at import time - must be client-only, no SSR.
const AdminMapPicker = dynamic(() => import("@/components/AdminMapPicker"), { ssr: false });

const emptyForm = { id: null, name: "", city: "", address: "", latitude: null, longitude: null, isActive: true, values: {} };

export default function ServiceBranchesAdminPage({ params }) {
  const serviceId = params.id;
  const [service, setService] = useState(null);
  const [attributes, setAttributes] = useState([]);
  const [branches, setBranches] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  async function load() {
    const [sRes, aRes, bRes] = await Promise.all([
      fetch(`/api/services/${serviceId}`),
      fetch("/api/attributes"),
      fetch(`/api/branches?serviceId=${serviceId}&includeInactive=true`),
    ]);
    if (sRes.ok) setService(await sRes.json());
    setAttributes(await aRes.json());
    setBranches(await bRes.json());
    setLoading(false);
  }
  useEffect(() => { load(); }, [serviceId]);

  // Branch-scoped attributes that apply to this service's category
  // (global branch-scoped attributes + ones scoped to this category).
  const branchAttributes = useMemo(() => {
    if (!service) return [];
    return attributes
      .filter((a) => a.scope === "branch")
      .filter((a) => a.categoryScopes.length === 0 || a.categoryScopes.some((cs) => cs.categoryId === service.categoryId))
      .sort((a, b) => a.displayOrder - b.displayOrder);
  }, [attributes, service]);

  function startCreate() {
    setForm(emptyForm);
    setError("");
  }

  function startEdit(branch) {
    const values = {};
    branch.attributeValues.forEach((av) => { values[av.attributeId] = av.value; });
    setForm({
      id: branch.id, name: branch.name, city: branch.city, address: branch.address || "",
      latitude: branch.latitude, longitude: branch.longitude, isActive: branch.isActive, values,
    });
    setError("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    if (form.latitude == null || form.longitude == null) {
      setError("Place the branch on the map first.");
      return;
    }
    const attributeValues = Object.entries(form.values).map(([attributeId, value]) => ({ attributeId, value }));
    const payload = {
      serviceId, name: form.name, city: form.city, address: form.address,
      latitude: form.latitude, longitude: form.longitude, isActive: form.isActive, attributeValues,
    };
    const res = await fetch(form.id ? `/api/branches/${form.id}` : "/api/branches", {
      method: form.id ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error || "Failed to save branch.");
      return;
    }
    startCreate();
    load();
  }

  async function handleDelete(id) {
    if (!confirm("Delete this branch?")) return;
    await fetch(`/api/branches/${id}`, { method: "DELETE" });
    load();
  }

  function renderInput(attr) {
    const value = form.values[attr.id] ?? "";
    const set = (v) => setForm((f) => ({ ...f, values: { ...f.values, [attr.id]: v } }));
    if (attr.dataType === "boolean") {
      return (
        <select value={value} onChange={(e) => set(e.target.value)} className="w-full border border-line bg-white px-3 py-2 text-sm">
          <option value="">—</option><option value="true">Yes</option><option value="false">No</option>
        </select>
      );
    }
    if (attr.dataType === "enum") {
      const options = (attr.enumOptions || "").split(",").map((s) => s.trim()).filter(Boolean);
      return (
        <select value={value} onChange={(e) => set(e.target.value)} className="w-full border border-line bg-white px-3 py-2 text-sm">
          <option value="">—</option>
          {options.map((o) => <option key={o} value={o}>{o}</option>)}
        </select>
      );
    }
    const inputType = attr.dataType === "number" ? "number" : attr.dataType === "url" ? "url" : "text";
    return <input type={inputType} value={value} onChange={(e) => set(e.target.value)} className="w-full border border-line bg-white px-3 py-2 text-sm" />;
  }

  if (loading) return <p className="text-sm text-ink/50">Loading…</p>;
  if (!service) return <p className="text-sm text-red-600">Service not found.</p>;

  return (
    <div>
      <a href="/admin/services" className="text-xs font-mono text-ink/50 hover:text-ink">← back to services</a>
      <p className="font-mono text-xs uppercase tracking-widest text-signal mt-4 mb-2">Branches</p>
      <h1 className="text-2xl font-semibold mb-6">{service.name}</h1>

      <form onSubmit={handleSubmit} className="card-index p-5 mb-8 space-y-4">
        <p className="text-sm font-medium">{form.id ? "Edit branch" : "Add a new branch"}</p>
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-mono uppercase text-ink/50 mb-1">Branch name</label>
            <input value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              required placeholder="e.g. Clifton Branch" className="w-full border border-line bg-white px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-mono uppercase text-ink/50 mb-1">City</label>
            <input value={form.city} onChange={(e) => setForm((f) => ({ ...f, city: e.target.value }))}
              required placeholder="e.g. Karachi" className="w-full border border-line bg-white px-3 py-2 text-sm" />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-mono uppercase text-ink/50 mb-1">Address (optional)</label>
            <input value={form.address} onChange={(e) => setForm((f) => ({ ...f, address: e.target.value }))}
              className="w-full border border-line bg-white px-3 py-2 text-sm" />
          </div>
          <div className="flex items-end">
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={form.isActive} onChange={(e) => setForm((f) => ({ ...f, isActive: e.target.checked }))} />
              Visible to public
            </label>
          </div>
        </div>

        <div>
          <label className="block text-xs font-mono uppercase text-ink/50 mb-1">Location</label>
          <AdminMapPicker
            latitude={form.latitude}
            longitude={form.longitude}
            onChange={(lat, lng) => setForm((f) => ({ ...f, latitude: lat, longitude: lng }))}
          />
        </div>

        {branchAttributes.length > 0 && (
          <div className="pt-2 border-t border-line space-y-3">
            <p className="text-xs font-mono uppercase text-ink/50">Branch details</p>
            {branchAttributes.map((attr) => (
              <div key={attr.id}>
                <label className="block text-xs text-ink/60 mb-1">
                  {attr.label}{attr.isRequired && <span className="text-red-500"> *</span>}
                </label>
                {renderInput(attr)}
              </div>
            ))}
          </div>
        )}

        {error && <p className="text-sm text-red-600">{error}</p>}
        <div className="flex gap-3">
          <button type="submit" className="bg-ink text-paper px-4 py-2 text-sm">{form.id ? "Save changes" : "Add branch"}</button>
          {form.id && <button type="button" onClick={startCreate} className="text-sm text-ink/60">Cancel edit</button>}
        </div>
      </form>

      <div className="card-index divide-y divide-line">
        {branches.map((b) => (
          <div key={b.id} className="p-4 flex items-center justify-between gap-4">
            <div>
              <p className="font-medium">{b.name} {!b.isActive && <span className="ml-2 text-xs font-mono text-amber">hidden</span>}</p>
              <p className="text-xs text-ink/50">{b.city}{b.address ? ` · ${b.address}` : ""}</p>
            </div>
            <div className="flex gap-3 text-sm">
              <button onClick={() => startEdit(b)} className="text-ink/70">Edit</button>
              <button onClick={() => handleDelete(b.id)} className="text-red-600">Delete</button>
            </div>
          </div>
        ))}
        {branches.length === 0 && <p className="p-4 text-sm text-ink/50">No branches yet — this service will show as a single detail page on the public site until you add one.</p>}
      </div>
    </div>
  );
}
