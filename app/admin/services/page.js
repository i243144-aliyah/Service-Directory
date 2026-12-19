"use client";
import { useEffect, useState } from "react";

const emptyForm = {
  id: null,
  name: "",
  cell: "",
  ptcl: "",
  whatsapp: "",
  categoryId: "",
  websiteUrl: "",
  isActive: true,
};

export default function ServicesAdminPage() {
  const [services, setServices] = useState([]);
  const [categories, setCategories] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [fieldErrors, setFieldErrors] = useState({});
  const [contactHint, setContactHint] = useState("");
  const [error, setError] = useState("");
  const [listError, setListError] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  async function load() {
    setLoading(true);
    setListError("");
    try {
      const [servicesResponse, categoriesResponse] = await Promise.all([
        fetch("/api/services?includeInactive=true", { cache: "no-store" }),
        fetch("/api/categories", { cache: "no-store" }),
      ]);
      if (!servicesResponse.ok || !categoriesResponse.ok) {
        throw new Error("Failed to load services and categories.");
      }
      const [serviceRows, categoryRows] = await Promise.all([
        servicesResponse.json(),
        categoriesResponse.json(),
      ]);
      setServices(serviceRows);
      setCategories(categoryRows);
    } catch (loadError) {
      setListError(loadError.message || "Failed to load services.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, []);

  function startCreate() {
    setForm(emptyForm);
    setFieldErrors({});
    setContactHint("");
    setError("");
  }

  function startEdit(service) {
    setForm({
      id: service.id,
      name: service.name,
      cell: service.cell || "",
      ptcl: service.ptcl || "",
      whatsapp: service.whatsapp || "",
      categoryId: service.categoryId || "",
      websiteUrl: service.websiteUrl || "",
      isActive: service.isActive,
    });
    setFieldErrors({});
    setContactHint("");
    setError("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function updateField(field, value) {
    setForm((current) => ({ ...current, [field]: value }));
    setFieldErrors((current) => ({ ...current, [field]: undefined }));
    setContactHint("");
    setError("");
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setFieldErrors({});
    setContactHint("");

    const hasContact = [form.cell, form.ptcl, form.whatsapp].some((value) => value.trim());
    if (!hasContact && !form.id) {
      setContactHint("Enter at least one contact number: Cell, PTCL, or WhatsApp.");
      return;
    }

    setSubmitting(true);
    const payload = {
      name: form.name,
      cell: form.cell,
      ptcl: form.ptcl,
      whatsapp: form.whatsapp,
      categoryId: form.categoryId || null,
      websiteUrl: form.websiteUrl,
      isActive: form.isActive,
    };

    try {
      const response = await fetch(form.id ? `/api/services/${form.id}` : "/api/services", {
        method: form.id ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        setContactHint("");
        setFieldErrors(data.errors || {});
        setError(data.error || (data.errors ? "Please correct the highlighted fields." : "Failed to save service."));
        return;
      }
      startCreate();
      await load();
    } catch {
      setError("Failed to save service. Check your connection and try again.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(id) {
    if (!confirm("Delete this service permanently?")) return;
    setError("");
    try {
      const response = await fetch(`/api/services/${id}`, { method: "DELETE" });
      if (!response.ok) {
        setError("Failed to delete service.");
        return;
      }
      await load();
    } catch {
      setError("Failed to delete service.");
    }
  }

  function fieldError(field) {
    return fieldErrors[field] && <p className="text-xs text-red-600 mt-1">{fieldErrors[field]}</p>;
  }

  return (
    <div>
      <p className="font-mono text-xs uppercase tracking-widest text-signal mb-2">Configuration</p>
      <h1 className="text-2xl font-semibold mb-6">Services</h1>

      <form onSubmit={handleSubmit} className="card-index p-5 mb-8 space-y-4">
        <p className="text-sm font-medium">{form.id ? "Edit service" : "Add a new service"}</p>

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-mono uppercase text-ink/50 mb-1" htmlFor="service-name">Name *</label>
            <input id="service-name" value={form.name} onChange={(event) => updateField("name", event.target.value)}
              required maxLength={120} placeholder="e.g. Jazz" className="w-full border border-line bg-white px-3 py-2 text-sm" />
            {fieldError("name")}
          </div>
          <div>
            <label className="block text-xs font-mono uppercase text-ink/50 mb-1" htmlFor="service-cell">Cell (helpline cell phone number)</label>
            <input id="service-cell" type="tel" value={form.cell} onChange={(event) => updateField("cell", event.target.value)}
              className="w-full border border-line bg-white px-3 py-2 text-sm" />
            {fieldError("cell")}
          </div>
          <div>
            <label className="block text-xs font-mono uppercase text-ink/50 mb-1" htmlFor="service-ptcl">PTCL</label>
            <input id="service-ptcl" type="tel" value={form.ptcl} onChange={(event) => updateField("ptcl", event.target.value)}
              className="w-full border border-line bg-white px-3 py-2 text-sm" />
            {fieldError("ptcl")}
          </div>
          <div>
            <label className="block text-xs font-mono uppercase text-ink/50 mb-1" htmlFor="service-whatsapp">WhatsApp</label>
            <input id="service-whatsapp" type="tel" value={form.whatsapp} onChange={(event) => updateField("whatsapp", event.target.value)}
              className="w-full border border-line bg-white px-3 py-2 text-sm" />
            {fieldError("whatsapp")}
          </div>
          {contactHint && (
            <p className="sm:col-span-2 text-sm text-red-600" role="alert">
              {contactHint}
            </p>
          )}
          <div>
            <label className="block text-xs font-mono uppercase text-ink/50 mb-1" htmlFor="service-category">Category</label>
            <select id="service-category" value={form.categoryId} onChange={(event) => updateField("categoryId", event.target.value)}
              className="w-full border border-line bg-white px-3 py-2 text-sm">
              <option value="">No category</option>
              {categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
            </select>
            {fieldError("categoryId")}
          </div>
          <div>
            <label className="block text-xs font-mono uppercase text-ink/50 mb-1" htmlFor="service-website-url">Website URL</label>
            <input id="service-website-url" type="url" value={form.websiteUrl} onChange={(event) => updateField("websiteUrl", event.target.value)}
              className="w-full border border-line bg-white px-3 py-2 text-sm" />
            {fieldError("websiteUrl")}
          </div>
          <div className="flex items-end">
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={form.isActive} onChange={(event) => updateField("isActive", event.target.checked)} />
              Active
            </label>
            {fieldError("isActive")}
          </div>
        </div>

        {error && <p className="text-sm text-red-600" role="alert">{error}</p>}
        <div className="flex gap-3">
          <button type="submit" disabled={submitting} className="bg-ink text-paper px-4 py-2 text-sm disabled:opacity-50">
            {submitting ? "Saving…" : form.id ? "Save changes" : "Add service"}
          </button>
          {form.id && <button type="button" onClick={startCreate} className="text-sm text-ink/60">Cancel edit</button>}
        </div>
      </form>

      {listError && <p className="text-sm text-red-600 mb-4" role="alert">{listError}</p>}
      <div className="card-index">
        <div className="hidden sm:grid sm:grid-cols-[minmax(10rem,2fr)_minmax(7rem,1fr)_minmax(7rem,1fr)_minmax(7rem,1fr)_auto] gap-4 p-4 border-b border-line text-xs font-mono uppercase text-ink/50">
          <p>Service</p><p>Cell</p><p>PTCL</p><p>WhatsApp</p><p>Actions</p>
        </div>
        <div className="divide-y divide-line">
          {loading ? (
            <p className="p-4 text-sm text-ink/50">Loading services…</p>
          ) : services.map((service) => (
            <div key={service.id} className="p-4 grid gap-3 sm:grid-cols-[minmax(10rem,2fr)_minmax(7rem,1fr)_minmax(7rem,1fr)_minmax(7rem,1fr)_auto] sm:items-center sm:gap-4">
              <div>
                <p className="font-medium">
                  {service.name}
                  {!service.isActive && <span className="ml-2 text-xs font-mono text-amber">hidden</span>}
                </p>
                <p className="text-xs text-ink/50">{service.category?.name || "No category"}</p>
              </div>
              <p className="hidden sm:block text-sm text-ink/70">{service.cell || "—"}</p>
              <p className="hidden sm:block text-sm text-ink/70">{service.ptcl || "—"}</p>
              <p className="hidden sm:block text-sm text-ink/70">{service.whatsapp || "—"}</p>
              <div className="flex gap-3 text-sm">
                <a href={`/admin/services/${service.id}/branches`} className="text-signal">Branches</a>
                <button onClick={() => startEdit(service)} className="text-ink/70">Edit</button>
                <button onClick={() => handleDelete(service.id)} className="text-red-600">Delete</button>
              </div>
            </div>
          ))}
          {!loading && services.length === 0 && <p className="p-4 text-sm text-ink/50">No services yet.</p>}
        </div>
      </div>
    </div>
  );
}
