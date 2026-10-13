"use client";
import { useEffect, useMemo, useState } from "react";

const emptyForm = { id: null, name: "", categoryId: "", logoUrl: "", isActive: true, values: {} };

export default function ServicesAdminPage() {
  const [services, setServices] = useState([]);
  const [categories, setCategories] = useState([]);
  const [attributes, setAttributes] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState("");

  async function load() {
    const [sRes, cRes, aRes] = await Promise.all([
      fetch("/api/services?includeInactive=true"),
      fetch("/api/categories"),
      fetch("/api/attributes"),
    ]);
    setServices(await sRes.json());
    setCategories(await cRes.json());
    setAttributes(await aRes.json());
  }
  useEffect(() => { load(); }, []);

  // Attributes that apply to the currently selected category:
  // global ones (no categoryScopes) plus ones explicitly scoped to it.
  const applicableAttributes = useMemo(() => {
    if (!form.categoryId) return [];
    return attributes
      .filter((a) => a.scope === "service") // branch-scoped ones are managed on the Branches page
      .filter((a) => a.categoryScopes.length === 0 || a.categoryScopes.some((cs) => cs.categoryId === form.categoryId))
      .sort((a, b) => a.displayOrder - b.displayOrder);
  }, [attributes, form.categoryId]);

  function startCreate() {
    setForm(emptyForm);
    setError("");
  }

  function startEdit(service) {
    const values = {};
    service.attributeValues.forEach((av) => { values[av.attributeId] = av.value; });
    setForm({
      id: service.id, name: service.name, categoryId: service.categoryId,
      logoUrl: service.logoUrl || "", isActive: service.isActive, values,
    });
    setError("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    const attributeValues = Object.entries(form.values).map(([attributeId, value]) => ({ attributeId, value }));
    const payload = { name: form.name, categoryId: form.categoryId, logoUrl: form.logoUrl, isActive: form.isActive, attributeValues };

    const res = await fetch(form.id ? `/api/services/${form.id}` : "/api/services", {
      method: form.id ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error || "Failed to save service.");
      return;
    }
    startCreate();
    load();
  }

  async function handleDelete(id) {
    if (!confirm("Delete this service permanently?")) return;
    await fetch(`/api/services/${id}`, { method: "DELETE" });
    load();
  }

  function renderInput(attr) {
    const value = form.values[attr.id] ?? "";
    const set = (v) => setForm((f) => ({ ...f, values: { ...f.values, [attr.id]: v } }));

    if (attr.dataType === "boolean") {
      return (
        <select value={value} onChange={(e) => set(e.target.value)} className="w-full border border-line bg-white px-3 py-2 text-sm">
          <option value="">—</option>
          <option value="true">Yes</option>
          <option value="false">No</option>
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
    return (
      <input type={inputType} value={value} onChange={(e) => set(e.target.value)}
        className="w-full border border-line bg-white px-3 py-2 text-sm" />
    );
  }

  return (
    <div>
      <p className="font-mono text-xs uppercase tracking-widest text-signal mb-2">Configuration</p>
      <h1 className="text-2xl font-semibold mb-6">Services</h1>

      <form onSubmit={handleSubmit} className="card-index p-5 mb-8 space-y-4">
        <p className="text-sm font-medium">{form.id ? "Edit service" : "Add a new service"}</p>
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-mono uppercase text-ink/50 mb-1">Name</label>
            <input value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              required placeholder="e.g. Jazz" className="w-full border border-line bg-white px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-mono uppercase text-ink/50 mb-1">Category</label>
            <select value={form.categoryId} onChange={(e) => setForm((f) => ({ ...f, categoryId: e.target.value }))} required
              className="w-full border border-line bg-white px-3 py-2 text-sm">
              <option value="">Select…</option>
              {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-mono uppercase text-ink/50 mb-1">Logo URL (optional)</label>
            <input value={form.logoUrl} onChange={(e) => setForm((f) => ({ ...f, logoUrl: e.target.value }))}
              className="w-full border border-line bg-white px-3 py-2 text-sm" />
          </div>
          <div className="flex items-end">
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={form.isActive} onChange={(e) => setForm((f) => ({ ...f, isActive: e.target.checked }))} />
              Visible to public
            </label>
          </div>
        </div>

        {form.categoryId && (
          <div className="pt-2 border-t border-line space-y-3">
            <p className="text-xs font-mono uppercase text-ink/50">Attributes for this category</p>
            {applicableAttributes.length === 0 && (
              <p className="text-sm text-ink/40">No attributes defined yet — add some under Attributes.</p>
            )}
            {applicableAttributes.map((attr) => (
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
          <button type="submit" className="bg-ink text-paper px-4 py-2 text-sm">{form.id ? "Save changes" : "Add service"}</button>
          {form.id && <button type="button" onClick={startCreate} className="text-sm text-ink/60">Cancel edit</button>}
        </div>
      </form>

      <div className="card-index divide-y divide-line">
        {services.map((s) => (
          <div key={s.id} className="p-4 flex items-center justify-between gap-4">
            <div>
              <p className="font-medium">
                {s.name}
                {!s.isActive && <span className="ml-2 text-xs font-mono text-amber">hidden</span>}
              </p>
              <p className="text-xs text-ink/50">{s.category?.name}</p>
            </div>
            <div className="flex gap-3 text-sm">
              <a href={`/admin/services/${s.id}/branches`} className="text-signal">Branches</a>
              <button onClick={() => startEdit(s)} className="text-ink/70">Edit</button>
              <button onClick={() => handleDelete(s.id)} className="text-red-600">Delete</button>
            </div>
          </div>
        ))}
        {services.length === 0 && <p className="p-4 text-sm text-ink/50">No services yet.</p>}
      </div>
    </div>
  );
}
