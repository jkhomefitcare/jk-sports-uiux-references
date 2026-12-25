"use client";

import { useEffect, useRef, useState } from "react";
import { PageHeader } from "@/components/admin";
import { toast } from "@/components/ui";
import { createPost, deletePost, listAdminPosts, updatePost } from "@/lib/api";
import { uploadToStorage } from "@/lib/supabase";
import { cn } from "@/lib/utils";

interface PostView {
  id: string;
  title: string;
  tag?: string | null;
  excerpt?: string | null;
  body?: string | null;
  imageUrl?: string | null;
  published: boolean;
  publishedAt?: string | null;
}
type DraftView = Partial<PostView>;

export default function AdminNews() {
  const [posts, setPosts] = useState<PostView[] | null>(null);
  const [editor, setEditor] = useState<{ id?: string } | null>(null);
  const [draft, setDraft] = useState<DraftView>({});
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);

  const load = async () => setPosts((await listAdminPosts()) as PostView[]);

  useEffect(() => {
    let alive = true;
    listAdminPosts()
      .then((p) => {
        if (alive) setPosts(p as PostView[]);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  const openNew = () => {
    setEditor({});
    setDraft({ published: false });
    setPhotoFile(null);
    setPhotoPreview(null);
  };
  const openEdit = (p: PostView) => {
    setEditor({ id: p.id });
    setDraft({ ...p });
    setPhotoFile(null);
    setPhotoPreview(p.imageUrl ?? null);
  };

  const save = async () => {
    if (!draft.title || busy) return toast("Title is required");
    setBusy(true);
    try {
      let imageUrl = draft.imageUrl ?? undefined;
      if (photoFile) imageUrl = await uploadToStorage(photoFile, "posts");
      const payload = {
        title: draft.title,
        tag: draft.tag || undefined,
        excerpt: draft.excerpt || undefined,
        body: draft.body || undefined,
        imageUrl,
        published: Boolean(draft.published),
      };
      if (editor?.id) await updatePost(editor.id, payload);
      else await createPost(payload);
      toast(editor?.id ? "Post updated" : "Post created");
      setEditor(null);
      await load();
    } catch {
      toast("Save failed — try again");
    } finally {
      setBusy(false);
    }
  };

  const togglePublish = async (p: PostView) => {
    await updatePost(p.id, { published: !p.published });
    toast(`${p.title} ${p.published ? "hidden" : "published"}`);
    await load();
  };

  const input = "w-full rounded-lg border border-outline-variant bg-surface-container-lowest px-4 py-2.5 font-body-md text-body-md text-on-surface placeholder:text-on-surface-variant/60 focus:border-primary-container focus:outline-none focus:ring-2 focus:ring-primary-container";
  const label = "mb-1.5 block font-label-lg text-label-lg text-on-surface";

  return (
    <>
      <PageHeader title="News & Blog" sub="Write wellness tips, announcements and articles. Toggle publish to show or hide them on the public site.">
        <button className="inline-flex items-center gap-2 rounded-lg bg-primary-container px-5 py-2.5 font-label-lg text-label-lg text-on-primary transition-colors hover:bg-primary" onClick={openNew}>
          <span className="material-symbols-outlined text-[18px]">add</span> New post
        </button>
      </PageHeader>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {(posts ?? []).map((p) => {
          const post = p;
          return (
            <article key={post.id as string} className="flex flex-col overflow-hidden rounded-xl border border-outline-variant bg-surface-container-lowest">
              {post.imageUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={post.imageUrl as string} alt="" className="h-36 w-full object-cover" />
              ) : (
                <div className="flex h-36 w-full items-center justify-center bg-surface-container">
                  <span className="material-symbols-outlined text-[40px] text-surface-variant">article</span>
                </div>
              )}
              <div className="flex flex-1 flex-col p-5">
                <div className="flex flex-wrap items-center gap-1.5">
                  {post.tag && <span className="rounded-full bg-clay-soft px-2.5 py-0.5 font-label-sm text-label-sm text-clay">{post.tag as string}</span>}
                  <span className={cn("rounded-full px-2.5 py-0.5 font-label-sm text-label-sm", post.published ? "bg-primary-fixed text-on-primary-fixed-variant" : "bg-surface-container-high text-on-surface-variant")}>
                    {post.published ? "Published" : "Draft"}
                  </span>
                </div>
                <h3 className="mt-2 font-headline-sm text-headline-sm text-on-surface">{post.title as string}</h3>
                {post.excerpt && <p className="mt-1 line-clamp-3 font-body-sm text-body-sm text-on-surface-variant">{post.excerpt as string}</p>}
                <div className="mt-auto flex items-center gap-2 pt-4">
                  <button className="flex-1 rounded-lg border border-outline-variant px-3 py-3 font-label-sm text-label-sm text-on-surface transition-colors hover:bg-surface-container-low" onClick={() => openEdit(post)}>Edit</button>
                  <label className="relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center" title={post.published ? "Unpublish" : "Publish"}>
                    <input type="checkbox" className="peer sr-only" checked={Boolean(post.published)} onChange={() => togglePublish(post)} />
                    <span className={cn("pointer-events-none absolute inset-0 rounded-full transition-colors", post.published ? "bg-primary-container" : "bg-outline-variant")} />
                    <span className={cn("absolute left-1 h-5 w-5 rounded-full bg-white shadow transition-transform", post.published && "translate-x-5")} />
                  </label>
                  <button className="rounded-full p-2 text-on-surface-variant transition-colors hover:bg-error/10 hover:text-error" aria-label="Delete post" onClick={async () => { await deletePost(post.id as string); toast("Post deleted"); await load(); }}>
                    <span className="material-symbols-outlined text-[18px]">delete</span>
                  </button>
                </div>
              </div>
            </article>
          );
        })}
        {(posts ?? []).length === 0 && (
          <div className="col-span-full rounded-xl border border-outline-variant bg-surface-container-lowest p-10 text-center">
            <span className="material-symbols-outlined text-[40px] text-surface-variant">newspaper</span>
            <p className="mt-2 font-headline-sm text-headline-sm text-on-surface">No posts yet</p>
            <p className="mt-1 font-body-sm text-body-sm text-on-surface-variant">Create your first article — flip publish to show it on the site.</p>
          </div>
        )}
      </div>

      {editor && (
        <div className="fixed inset-0 z-[70]">
          <div className="absolute inset-0 bg-on-surface/45 backdrop-blur-[2px]" onClick={() => setEditor(null)} />
          <aside className="slide-in absolute right-0 top-0 flex h-full w-full max-w-xl flex-col bg-surface shadow-2xl">
            <header className="flex items-center justify-between border-b border-outline-variant bg-surface-container-lowest px-6 py-4">
              <h2 className="font-headline-sm text-headline-sm text-on-surface">{editor.id ? "Edit post" : "New post"}</h2>
              <button className="rounded-full p-2 text-on-surface-variant hover:bg-surface-container-low" onClick={() => setEditor(null)} aria-label="Close">
                <span className="material-symbols-outlined">close</span>
              </button>
            </header>
            <div className="flex-1 space-y-5 overflow-y-auto p-6">
              <div>
                <label className={label} htmlFor="np-title">Title *</label>
                <input id="np-title" className={input} value={(draft.title as string) ?? ""} onChange={(e) => setDraft({ ...draft, title: e.target.value })} />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className={label} htmlFor="np-tag">Tag</label>
                  <input id="np-tag" className={input} placeholder="e.g. Recovery" value={(draft.tag as string) ?? ""} onChange={(e) => setDraft({ ...draft, tag: e.target.value })} />
                </div>
                <div>
                  <p className={label}>Cover image</p>
                  <div className="flex items-center gap-3">
                    {photoPreview && (
                      // Local preview may be a blob: URL — next/image does not support it.
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={photoPreview} alt="" className="h-12 w-16 rounded-lg border border-outline-variant object-cover" />
                    )}
                    <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (!f) return;
                      setPhotoFile(f);
                      setPhotoPreview(URL.createObjectURL(f));
                    }} />
                    <button className="inline-flex items-center gap-1.5 rounded-lg border border-outline-variant bg-surface-container-lowest px-3 py-3 font-label-sm text-label-sm text-on-surface transition-colors hover:bg-surface-container-low" onClick={() => fileRef.current?.click()}>
                      <span className="material-symbols-outlined text-[16px] text-primary">add_a_photo</span>
                      {photoFile || photoPreview ? "Change" : "Upload"}
                    </button>
                  </div>
                </div>
              </div>
              <div>
                <label className={label} htmlFor="np-excerpt">Excerpt</label>
                <textarea id="np-excerpt" rows={2} className={input} placeholder="Short summary shown on cards…" value={(draft.excerpt as string) ?? ""} onChange={(e) => setDraft({ ...draft, excerpt: e.target.value })} />
              </div>
              <div>
                <label className={label} htmlFor="np-body">Body</label>
                <textarea id="np-body" rows={10} className={input} placeholder="Full article…" value={(draft.body as string) ?? ""} onChange={(e) => setDraft({ ...draft, body: e.target.value })} />
              </div>
              <div className="flex items-center justify-between rounded-lg border border-outline-variant bg-surface-container-low px-4 py-3">
                <div>
                  <p className="font-label-lg text-label-lg text-on-surface">Publish on the website</p>
                  <p className="font-body-sm text-body-sm text-on-surface-variant">Shows in the public news section.</p>
                </div>
                <label className="relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center">
                  <input type="checkbox" className="peer sr-only" checked={Boolean(draft.published)} onChange={(e) => setDraft({ ...draft, published: e.target.checked })} />
                  <span className={cn("pointer-events-none absolute inset-0 rounded-full transition-colors", draft.published ? "bg-primary-container" : "bg-outline-variant")} />
                  <span className={cn("absolute left-1 h-5 w-5 rounded-full bg-white shadow transition-transform", draft.published && "translate-x-5")} />
                </label>
              </div>
            </div>
            <div className="flex gap-2 border-t border-outline-variant bg-surface-container-lowest px-6 py-4">
              <button className="flex-1 rounded-lg bg-primary-container px-4 py-2.5 font-label-lg text-label-lg text-on-primary transition-colors hover:bg-primary disabled:opacity-45" disabled={busy} onClick={save}>
                {busy ? "Saving…" : editor.id ? "Save changes" : "Create post"}
              </button>
              <button className="flex-1 rounded-lg border border-outline-variant px-4 py-2.5 font-label-lg text-label-lg text-on-surface transition-colors hover:bg-surface-container-low" onClick={() => setEditor(null)}>Cancel</button>
            </div>
          </aside>
        </div>
      )}
    </>
  );
}
