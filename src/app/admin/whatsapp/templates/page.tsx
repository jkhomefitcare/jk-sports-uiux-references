"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { PageHeader } from "@/components/admin";
import { WhatsAppBubble, toast } from "@/components/ui";
import { httpDelete, httpGet, httpPatch, httpPost } from "@/lib/api";
import { cn } from "@/lib/utils";
import { waMeLink, type WhatsAppAdminPayload } from "@/lib/whatsapp";

const SUBNAV = [
  { href: "/admin/whatsapp", label: "Settings & stats" },
  { href: "/admin/whatsapp/templates", label: "Message templates" },
  { href: "/admin/whatsapp/broadcast", label: "Broadcast lists" },
  { href: "/admin/whatsapp/links", label: "Links & QR codes" },
];

export default function WhatsAppTemplatesPage() {
  const [data, setData] = useState<WhatsAppAdminPayload | null>(null);
  const [error, setError] = useState("");
  const [title, setTitle] = useState("");
  const [shortcut, setShortcut] = useState("");
  const [body, setBody] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      setData(await httpGet<WhatsAppAdminPayload>("/api/admin/whatsapp"));
      setError("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load templates");
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    httpGet<WhatsAppAdminPayload>("/api/admin/whatsapp")
      .then((payload) => {
        if (!cancelled) setData(payload);
      })
      .catch((e) => {
        if (!cancelled) setError(e instanceof Error ? e.message : "Failed to load templates");
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const resetForm = () => {
    setTitle("");
    setShortcut("");
    setBody("");
    setEditingId(null);
  };

  const save = async () => {
    setBusy(true);
    try {
      if (editingId) {
        await httpPatch(`/api/admin/whatsapp/templates/${editingId}`, {
          title,
          shortcut: shortcut || null,
          body,
        });
        toast("Template updated");
      } else {
        await httpPost("/api/admin/whatsapp/templates", {
          title,
          shortcut: shortcut || null,
          body,
        });
        toast("Template added");
      }
      resetForm();
      await load();
    } catch (e) {
      toast(e instanceof Error ? e.message : "Could not save template");
    } finally {
      setBusy(false);
    }
  };

  const remove = async (id: string, label: string) => {
    if (!window.confirm(`Delete template "${label}"?`)) return;
    try {
      await httpDelete(`/api/admin/whatsapp/templates/${id}`);
      toast("Template deleted");
      if (editingId === id) resetForm();
      await load();
    } catch (e) {
      toast(e instanceof Error ? e.message : "Could not delete template");
    }
  };

  const copyText = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast("Copied — paste it in WhatsApp Business App");
    } catch {
      toast("Copy failed — select the text manually");
    }
  };

  return (
    <>
      <PageHeader title="WhatsApp templates" sub="Reusable message texts. Copy one, or open it in WhatsApp with the text ready to send. Use {name} to personalise per client." />
      <nav className="mb-6 flex flex-wrap gap-2">
        {SUBNAV.map((n) => (
          <Link key={n.href} href={n.href} className={cn("chip", n.href === "/admin/whatsapp/templates" && "chip-on")}>
            {n.label}
          </Link>
        ))}
      </nav>

      {error && <p className="card mb-6 p-5 text-error">Could not load: {error}</p>}
      {!data && !error && <p className="card mb-6 p-5 text-on-surface-variant">Loading templates…</p>}

      <div className="grid gap-6 xl:grid-cols-5">
        <div className="card p-6 xl:col-span-2">
          <h2 className="font-display text-lg font-semibold">
            {editingId ? "Edit template" : "New template"}
          </h2>
          <label className="label mt-4" htmlFor="tpl-title">Title</label>
          <input id="tpl-title" className="input" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Price list" />
          <label className="label mt-4" htmlFor="tpl-shortcut">Shortcut (optional)</label>
          <input id="tpl-shortcut" className="input" value={shortcut} onChange={(e) => setShortcut(e.target.value)} placeholder="e.g. price" />
          <label className="label mt-4" htmlFor="tpl-body">Message text</label>
          <textarea id="tpl-body" className="input" rows={6} value={body} onChange={(e) => setBody(e.target.value)} placeholder="Hi {name}, …" />
          <div className="mt-5 flex flex-wrap gap-2">
            <button type="button" className="btn btn-primary" disabled={busy || !title.trim() || !body.trim()} onClick={save}>
              {busy ? "Saving…" : editingId ? "Save changes" : "Add template"}
            </button>
            {editingId && (
              <button type="button" className="btn btn-ghost" onClick={resetForm}>
                Cancel edit
              </button>
            )}
          </div>
        </div>

        <div className="grid content-start gap-4 xl:col-span-3">
          {data?.templates.map((t) => {
            const preview = t.body.replaceAll("{name}", "Customer");
            return (
              <div key={t.id} className="card p-5">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <p className="font-display font-semibold">
                    {t.title}
                    {t.shortcut && <span className="ml-2 rounded bg-surface-container-low px-2 py-0.5 font-body-sm text-body-sm text-on-surface-variant">/{t.shortcut}</span>}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <button type="button" className="btn btn-ghost" onClick={() => copyText(t.body)}>Copy</button>
                    <a
                      className="btn btn-ghost"
                      href={waMeLink(data.settings.phone, t.body.replaceAll("{name}", "there"))}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Open in WhatsApp
                    </a>
                    <button
                      type="button"
                      className="btn btn-ghost"
                      onClick={() => {
                        setEditingId(t.id);
                        setTitle(t.title);
                        setShortcut(t.shortcut ?? "");
                        setBody(t.body);
                      }}
                    >
                      Edit
                    </button>
                    <button type="button" className="btn btn-ghost text-error" onClick={() => remove(t.id, t.title)}>
                      Delete
                    </button>
                  </div>
                </div>
                <div className="rounded-3xl bg-[#efe8dd] p-4">
                  <WhatsAppBubble>{preview}</WhatsAppBubble>
                </div>
              </div>
            );
          })}
          {data && data.templates.length === 0 && (
            <p className="card p-6 text-on-surface-variant">No templates yet — add your first one with the form.</p>
          )}
        </div>
      </div>
    </>
  );
}
