"use client";
import { useEffect, useState } from "react";
import dynamic from "next/dynamic";

// Leaflet touches `window` at import time - must be client-only, no SSR.
const AdminMapPicker = dynamic(() => import("@/components/AdminMapPicker"), { ssr: false });

const emptyForm = {
  id: null,
  name: "",
  city: "",
  address: "",
  latitude: null,
  longitude: null,
  cell: "",
  ptcl: "",
  whatsapp: "",
  isActive: true,
};

export default function ServiceBranchesAdminPage({ params }) {
  const serviceId = params.id;
  const [service, setService] = useState(null);
  const [branches, setBranches] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  async function load() {
    setLoading(true);
    try {
      const [serviceResponse, branchesResponse] = await Promise.all([
        fetch(`/api/services/${serviceId}`, { cache: "no-store" }),
        fetch(`/api/branches?serviceId=${serviceId}&includeInactive=true`, { cache: "no-store" }),
      ]);
      if (!serviceResponse.ok || !branchesResponse.ok) throw new Error("Failed to load branch data.");
      const [serviceData, branchRows] = await Promise.all([
        serviceResponse.json(),
        branchesResponse.json(),
      ]);
      setService(serviceData);
      setBranches(branchRows);
      setError("");
    } catch (loadError) {
      setError(loadError.message || "Failed to load branch data.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, [serviceId]);

  function startCreate() {
    setForm(emptyForm);
    setFieldErrors({});
    setError("");
  }

  function startEdit(branch) {
    setForm({
      id: branch.id,
      name: branch.name,
      city: branch.city,
      address: branch.address || "",
      latitude: branch.latitude,
      longitude: branch.longitude,
      cell: branch.cell || "",
      ptcl: branch.ptcl || "",
      whatsapp: branch.whatsapp || "",
      isActive: branch.isActive,
    });
    setFieldErrors({});
    setError("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function updateField(field, value) {
    setForm((current) => ({ ...current, [field]: value }));
    setFieldErrors((current) => ({ ...current, [field]: undefined }));
    setError("");
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setFieldErrors({});
    if (form.latitude == null || form.longitude == null) {
      setFieldErrors({ latitude: "Place the branch on the map first." });
      return;
    }

    setSubmitting(true);
    const payload = {
      serviceId,
      name: form.name,
      city: form.city,
      address: form.address,
      latitude: form.latitude,
      longitude: form.longitude,
      cell: form.cell,
      ptcl: form.ptcl,
      whatsapp: form.whatsapp,
      isActive: form.isActive,
    };

    try {
      const response = await fetch(form.id ? `/api/branches/${form.id}` : "/api/branches", {
        method: form.id ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        setFieldErrors(data.errors || {});
        setError(data.error || (data.errors ? "Please correct the highlighted fields." : "Failed to save branch."));
        return;
      }
      startCreate();
      await load();
    } catch {
      setError("Failed to save branch. Check your connection and try again.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(id) {
    if (!confirm("Delete this branch?")) return;
    try {
      const response = await fetch(`/api/branches/${id}`, { method: "DELETE" });
      if (!response.ok) {
        setError("Failed to delete branch.");
        return;
      }
      await load();
    } catch {
      setError("Failed to delete branch.");
    }
  }

  function fieldError(field) {
    return fieldErrors[field] && <p className="text-xs text-red-600 mt-1">{fieldErrors[field]}</p>;
  }

  if (loading && !service) return <p className="text-sm text-ink/50">Loading…</p>;
  if (!service) return <p className="text-sm text-red-600">{error || "Service not found."}</p>;

  return (
    <div>
      <a href="/admin/services" className="text-xs font-mono text-ink/50 hover:text-ink">← back to services</a>
      <p className="font-mono text-xs uppercase tracking-widest text-signal mt-4 mb-2">Branches</p>
      <h1 className="text-2xl font-semibold mb-6">{service.name}</h1>

      <form onSubmit={handleSubmit} className="card-index p-5 mb-8 space-y-4">
        <p className="text-sm font-medium">{form.id ? "Edit branch" : "Add a new branch"}</p>
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-mono uppercase text-ink/50 mb-1" htmlFor="branch-name">Branch name</label>
            <input id="branch-name" value={form.name} onChange={(event) => updateField("name", event.target.value)}
              required placeholder="e.g. Clifton Branch" className="w-full border border-line bg-white px-3 py-2 text-sm" />
            {fieldError("name")}
          </div>
          <div>
            <label className="block text-xs font-mono uppercase text-ink/50 mb-1" htmlFor="branch-city">City</label>
            <input id="branch-city" value={form.city} onChange={(event) => updateField("city", event.target.value)}
              required placeholder="e.g. Karachi" className="w-full border border-line bg-white px-3 py-2 text-sm" />
            {fieldError("city")}
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-mono uppercase text-ink/50 mb-1" htmlFor="branch-address">Address (optional)</label>
            <input id="branch-address" value={form.address} onChange={(event) => updateField("address", event.target.value)}
              className="w-full border border-line bg-white px-3 py-2 text-sm" />
            {fieldError("address")}
          </div>
          <div>
            <label className="block text-xs font-mono uppercase text-ink/50 mb-1" htmlFor="branch-cell">Cell</label>
            <input id="branch-cell" type="tel" value={form.cell} onChange={(event) => updateField("cell", event.target.value)}
              className="w-full border border-line bg-white px-3 py-2 text-sm" />
            {fieldError("cell")}
          </div>
          <div>
            <label className="block text-xs font-mono uppercase text-ink/50 mb-1" htmlFor="branch-ptcl">PTCL</label>
            <input id="branch-ptcl" type="tel" value={form.ptcl} onChange={(event) => updateField("ptcl", event.target.value)}
              className="w-full border border-line bg-white px-3 py-2 text-sm" />
            {fieldError("ptcl")}
          </div>
          <div>
            <label className="block text-xs font-mono uppercase text-ink/50 mb-1" htmlFor="branch-whatsapp">WhatsApp</label>
            <input id="branch-whatsapp" type="tel" value={form.whatsapp} onChange={(event) => updateField("whatsapp", event.target.value)}
              className="w-full border border-line bg-white px-3 py-2 text-sm" />
            {fieldError("whatsapp")}
          </div>
          <div className="flex items-end">
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={form.isActive} onChange={(event) => updateField("isActive", event.target.checked)} />
              Visible to public
            </label>
            {fieldError("isActive")}
          </div>
        </div>

        <div>
          <label className="block text-xs font-mono uppercase text-ink/50 mb-1">Location</label>
          <AdminMapPicker
            latitude={form.latitude}
            longitude={form.longitude}
            onChange={(latitude, longitude) => {
              setForm((current) => ({ ...current, latitude, longitude }));
              setFieldErrors((current) => ({ ...current, latitude: undefined, longitude: undefined }));
              setError("");
            }}
          />
          {fieldError("latitude")}
          {fieldError("longitude")}
        </div>

        {error && <p className="text-sm text-red-600" role="alert">{error}</p>}
        <div className="flex gap-3">
          <button type="submit" disabled={submitting} className="bg-ink text-paper px-4 py-2 text-sm disabled:opacity-50">
            {submitting ? "Saving…" : form.id ? "Save changes" : "Add branch"}
          </button>
          {form.id && <button type="button" onClick={startCreate} className="text-sm text-ink/60">Cancel edit</button>}
        </div>
      </form>

      <div className="card-index divide-y divide-line">
        {branches.map((branch) => (
          <div key={branch.id} className="p-4 flex items-center justify-between gap-4">
            <div>
              <p className="font-medium">{branch.name} {!branch.isActive && <span className="ml-2 text-xs font-mono text-amber">hidden</span>}</p>
              <p className="text-xs text-ink/50">{branch.city}{branch.address ? ` · ${branch.address}` : ""}</p>
            </div>
            <div className="flex gap-3 text-sm">
              <button onClick={() => startEdit(branch)} className="text-ink/70">Edit</button>
              <button onClick={() => handleDelete(branch.id)} className="text-red-600">Delete</button>
            </div>
          </div>
        ))}
        {branches.length === 0 && <p className="p-4 text-sm text-ink/50">No branches yet — this service will show as a single detail page on the public site until you add one.</p>}
      </div>
    </div>
  );
}
