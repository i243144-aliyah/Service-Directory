"use client";
import { useEffect, useState } from "react";

export default function CategoriesAdminPage() {
  const [categories, setCategories] = useState([]);
  const [name, setName] = useState("");
  const [displayOrder, setDisplayOrder] = useState(0);
  const [error, setError] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [editName, setEditName] = useState("");

  async function load() {
    const res = await fetch("/api/categories");
    setCategories(await res.json());
  }
  useEffect(() => { load(); }, []);

  async function handleCreate(e) {
    e.preventDefault();
    setError("");
    const res = await fetch("/api/categories", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, displayOrder }),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error || "Failed to create category.");
      return;
    }
    setName("");
    setDisplayOrder(0);
    load();
  }

  async function handleDelete(id) {
    if (!confirm("Delete this category? This only works if no services use it.")) return;
    const res = await fetch(`/api/categories/${id}`, { method: "DELETE" });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      alert(data.error || "Failed to delete.");
      return;
    }
    load();
  }

  async function handleSaveEdit(id) {
    await fetch(`/api/categories/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: editName }),
    });
    setEditingId(null);
    load();
  }

  return (
    <div>
      <p className="font-mono text-xs uppercase tracking-widest text-signal mb-2">Configuration</p>
      <h1 className="text-2xl font-semibold mb-6">Categories</h1>

      <form onSubmit={handleCreate} className="flex flex-wrap gap-3 mb-8 items-end">
        <div>
          <label className="block text-xs font-mono uppercase text-ink/50 mb-1">Name</label>
          <input value={name} onChange={(e) => setName(e.target.value)} required
            className="border border-line bg-white px-3 py-2 text-sm" placeholder="e.g. Telecom" />
        </div>
        <div>
          <label className="block text-xs font-mono uppercase text-ink/50 mb-1">Display order</label>
          <input type="number" value={displayOrder} onChange={(e) => setDisplayOrder(e.target.value)}
            className="border border-line bg-white px-3 py-2 text-sm w-24" />
        </div>
        <button type="submit" className="bg-ink text-paper px-4 py-2 text-sm">Add category</button>
      </form>
      {error && <p className="text-sm text-red-600 mb-4">{error}</p>}

      <div className="card-index divide-y divide-line">
        {categories.map((c) => (
          <div key={c.id} className="p-4 flex items-center justify-between gap-4">
            {editingId === c.id ? (
              <input value={editName} onChange={(e) => setEditName(e.target.value)}
                className="border border-line bg-white px-2 py-1 text-sm flex-1" />
            ) : (
              <div>
                <p className="font-medium">{c.name}</p>
                <p className="text-xs text-ink/50">order: {c.displayOrder}</p>
              </div>
            )}
            <div className="flex gap-2 text-sm">
              {editingId === c.id ? (
                <>
                  <button onClick={() => handleSaveEdit(c.id)} className="text-signal">Save</button>
                  <button onClick={() => setEditingId(null)} className="text-ink/50">Cancel</button>
                </>
              ) : (
                <>
                  <button onClick={() => { setEditingId(c.id); setEditName(c.name); }} className="text-ink/70">Edit</button>
                  <button onClick={() => handleDelete(c.id)} className="text-red-600">Delete</button>
                </>
              )}
            </div>
          </div>
        ))}
        {categories.length === 0 && <p className="p-4 text-sm text-ink/50">No categories yet.</p>}
      </div>
    </div>
  );
}
