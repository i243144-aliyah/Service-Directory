"use client";
import { useState } from "react";

function phoneHref(number) {
  const digits = number.replace(/\D/g, "");
  return `tel:${number.startsWith("+") ? "+" : ""}${digits}`;
}

export default function MyDirectory({ initialContacts }) {
  const [contacts, setContacts] = useState(initialContacts);
  const [type, setType] = useState("CELL");
  const [number, setNumber] = useState("");
  const [description, setDescription] = useState("");
  const [errors, setErrors] = useState({});
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [deleting, setDeleting] = useState(null);

  function signedOut(response) {
    if (response.status !== 401) return false;
    window.location.assign("/login?next=/my-directory");
    return true;
  }

  async function addContact(event) {
    event.preventDefault();
    setSubmitting(true); setErrors({}); setError(""); setMessage("");
    try {
      const response = await fetch("/api/my-directory/contacts", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ type, number, description }) });
      if (signedOut(response)) return;
      const data = await response.json();
      if (!response.ok) { setErrors(data.errors || {}); setError(data.error || "Could not save this contact."); return; }
      setContacts((current) => [data, ...current]); setType("CELL"); setNumber(""); setDescription(""); setMessage("Contact saved.");
    } catch { setError("Could not save this contact. Check your connection and try again."); }
    finally { setSubmitting(false); }
  }

  async function deleteContact(id) {
    if (!window.confirm("Delete this contact?")) return;
    setDeleting(id); setError(""); setMessage("");
    try {
      const response = await fetch(`/api/my-directory/contacts/${id}`, { method: "DELETE" });
      if (signedOut(response)) return;
      const data = await response.json();
      if (!response.ok) { setError(data.error || "Could not delete this contact."); return; }
      setContacts((current) => current.filter((contact) => contact.id !== id)); setMessage("Contact deleted.");
    } catch { setError("Could not delete this contact. Check your connection and try again."); }
    finally { setDeleting(null); }
  }

  return <div className="grid md:grid-cols-2 gap-6">
    <form onSubmit={addContact} className="card-index p-5 space-y-4">
      <h2 className="font-medium">Add a contact</h2>
      <div><label htmlFor="directory-number" className="block text-xs font-mono uppercase text-ink/50 mb-1">Contact number *</label><input id="directory-number" type="tel" required value={number} onChange={(event) => setNumber(event.target.value)} className="w-full border border-line bg-white px-3 py-2 text-sm" />{errors.number&&<p className="text-xs text-red-600 mt-1">{errors.number}</p>}</div>
      <div><label htmlFor="directory-type" className="block text-xs font-mono uppercase text-ink/50 mb-1">Type *</label><select id="directory-type" required value={type} onChange={(event) => setType(event.target.value)} className="w-full border border-line bg-white px-3 py-2 text-sm"><option value="CELL">Cell no</option><option value="PTCL">PTCL</option></select>{errors.type&&<p className="text-xs text-red-600 mt-1">{errors.type}</p>}</div>
      <div><label htmlFor="directory-description" className="block text-xs font-mono uppercase text-ink/50 mb-1">Description (optional)</label><textarea id="directory-description" maxLength={200} value={description} onChange={(event) => setDescription(event.target.value)} className="w-full border border-line bg-white px-3 py-2 text-sm" />{errors.description&&<p className="text-xs text-red-600 mt-1">{errors.description}</p>}</div>
      {error&&<p role="alert" className="text-sm text-red-600">{error}</p>}{message&&<p role="status" className="text-sm text-signal">{message}</p>}
      <button disabled={submitting} className="bg-ink text-paper px-4 py-2 text-sm disabled:opacity-50">{submitting?"Saving…":"Add contact"}</button>
    </form>
    <section className="space-y-3"><h2 className="font-medium">Your directory</h2>{contacts.length===0?<p className="card-index p-4 text-sm text-ink/60">You haven't saved any contacts yet.</p>:contacts.map((contact)=><article key={contact.id} className="card-index p-4"><p className="font-mono text-[11px] uppercase tracking-wide text-ink/50">{contact.type==="CELL"?"Cell no":"PTCL"}</p><a href={phoneHref(contact.number)} className="mt-1 inline-block font-mono text-lg text-signal underline break-all">{contact.number}</a>{contact.description&&<p className="mt-2 text-sm text-ink/60">{contact.description}</p>}<button disabled={deleting===contact.id} onClick={()=>deleteContact(contact.id)} className="mt-3 text-sm text-red-600 disabled:opacity-50">{deleting===contact.id?"Deleting…":"Delete"}</button></article>)}</section>
  </div>;
}
