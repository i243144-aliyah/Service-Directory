"use client";
import { useEffect, useState } from "react";

const TYPES = [
  { value: "text", label: "Text" },
  { value: "phone", label: "Phone / Helpline" },
  { value: "url", label: "URL / Link" },
  { value: "number", label: "Number" },
  { value: "boolean", label: "Yes / No" },
  { value: "enum", label: "Dropdown (fixed options)" },
];

export default function AttributesAdminPage() {
  const [attributes, setAttributes] = useState([]);
  const [categories, setCategories] = useState([]);
  const [form, setForm] = useState({
    key: "", label: "", dataType: "text", scope: "service", isRequired: false,
    displayOrder: 0, enumOptions: "", categoryIds: [],
  });
  const [error, setError] = useState("");

  async function load() {
    const [aRes, cRes] = await Promise.all([fetch("/api/attributes"), fetch("/api/categories")]);
    setAttributes(await aRes.json());
    setCategories(await cRes.json());
  }
  useEffect(() => { load(); }, []);

  function autoKey(label) {
    return label.toLowerCase().trim().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "");
  }

  async function handleCreate(e) {
    e.preventDefault();
    setError("");
    const res = await fetch("/api/attributes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error || "Failed to create attribute.");
      return;
    }
    setForm({ key: "", label: "", dataType: "text", scope: "service", isRequired: false, displayOrder: 0, enumOptions: "", categoryIds: [] });
    load();
  }

  async function handleDelete(id) {
    if (!confirm("Delete this attribute? Existing values for it on services will be removed.")) return;
    await fetch(`/api/attributes/${id}`, { method: "DELETE" });
    load();
  }

  function toggleCategory(id) {
    setForm((f) => ({
      ...f,
      categoryIds: f.categoryIds.includes(id) ? f.categoryIds.filter((x) => x !== id) : [...f.categoryIds, id],
    }));
  }

  return (
    <div>
      <p className="font-mono text-xs uppercase tracking-widest text-signal mb-2">Configuration</p>
      <h1 className="text-2xl font-semibold mb-2">Attribute definitions</h1>
      <p className="text-sm text-ink/60 mb-6 max-w-2xl">
        This is the "schema" — define a field once (like <em>Helpline Number</em>) and reuse it across
        every service. Leave categories unchecked to apply it globally to all services.
      </p>

      <form onSubmit={handleCreate} className="card-index p-5 mb-8 space-y-4">
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-mono uppercase text-ink/50 mb-1">Label</label>
            <input
              value={form.label}
              onChange={(e) => setForm((f) => ({ ...f, label: e.target.value, key: f.key || autoKey(e.target.value) }))}
              required placeholder="e.g. Helpline Number"
              className="w-full border border-line bg-white px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-mono uppercase text-ink/50 mb-1">Key (machine name)</label>
            <input
              value={form.key}
              onChange={(e) => setForm((f) => ({ ...f, key: e.target.value }))}
              required pattern="[a-z0-9_]+" placeholder="helpline_number"
              className="w-full border border-line bg-white px-3 py-2 text-sm font-mono"
            />
          </div>
          <div>
            <label className="block text-xs font-mono uppercase text-ink/50 mb-1">Type</label>
            <select value={form.dataType} onChange={(e) => setForm((f) => ({ ...f, dataType: e.target.value }))}
              className="w-full border border-line bg-white px-3 py-2 text-sm">
              {TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-mono uppercase text-ink/50 mb-1">Applies at</label>
            <select value={form.scope} onChange={(e) => setForm((f) => ({ ...f, scope: e.target.value }))}
              className="w-full border border-line bg-white px-3 py-2 text-sm">
              <option value="service">Service level (one value, e.g. Website)</option>
              <option value="branch">Branch level (one value per branch, e.g. branch phone)</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-mono uppercase text-ink/50 mb-1">Display order</label>
            <input type="number" value={form.displayOrder} onChange={(e) => setForm((f) => ({ ...f, displayOrder: e.target.value }))}
              className="w-full border border-line bg-white px-3 py-2 text-sm" />
          </div>
          {form.dataType === "enum" && (
            <div className="sm:col-span-2">
              <label className="block text-xs font-mono uppercase text-ink/50 mb-1">Options (comma-separated)</label>
              <input value={form.enumOptions} onChange={(e) => setForm((f) => ({ ...f, enumOptions: e.target.value }))}
                placeholder="e.g. Prepaid, Postpaid" className="w-full border border-line bg-white px-3 py-2 text-sm" />
            </div>
          )}
        </div>

        <div>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={form.isRequired} onChange={(e) => setForm((f) => ({ ...f, isRequired: e.target.checked }))} />
            Required on every service it applies to
          </label>
        </div>

        <div>
          <p className="text-xs font-mono uppercase text-ink/50 mb-2">Applies to (leave blank = all categories)</p>
          <div className="flex flex-wrap gap-3">
            {categories.map((c) => (
              <label key={c.id} className="flex items-center gap-1.5 text-sm border border-line px-2 py-1 bg-white">
                <input type="checkbox" checked={form.categoryIds.includes(c.id)} onChange={() => toggleCategory(c.id)} />
                {c.name}
              </label>
            ))}
            {categories.length === 0 && <p className="text-sm text-ink/40">Create a category first.</p>}
          </div>
        </div>

        {error && <p className="text-sm text-red-600">{error}</p>}
        <button type="submit" className="bg-ink text-paper px-4 py-2 text-sm">Add attribute</button>
      </form>

      <div className="card-index divide-y divide-line">
        {attributes.map((a) => (
          <div key={a.id} className="p-4 flex items-center justify-between gap-4">
            <div>
              <p className="font-medium">{a.label} <span className="text-xs font-mono text-ink/40">({a.key})</span></p>
              <p className="text-xs text-ink/50">
                {TYPES.find((t) => t.value === a.dataType)?.label || a.dataType}
                {" · "}{a.scope === "branch" ? "per-branch" : "per-service"}
                {a.isRequired ? " · required" : ""}
                {" · "}{a.categoryScopes?.length ? `${a.categoryScopes.length} categor${a.categoryScopes.length === 1 ? "y" : "ies"}` : "all categories"}
              </p>
            </div>
            <button onClick={() => handleDelete(a.id)} className="text-red-600 text-sm">Delete</button>
          </div>
        ))}
        {attributes.length === 0 && <p className="p-4 text-sm text-ink/50">No attributes yet.</p>}
      </div>
    </div>
  );
}
