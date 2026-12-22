'use client';

import { useState } from 'react';
import { BiHeart } from 'react-icons/bi';

export function LikeButton({ articleId, initialLikes }: { articleId: string; initialLikes: number }) {
  const [likes, setLikes] = useState(initialLikes);
  const [liked, setLiked] = useState(false);
  const [busy, setBusy] = useState(false);

  async function handleLike() {
    if (liked || busy) return;
    setBusy(true);
    try {
      const res = await fetch('/api/news/like', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ article_id: articleId }),
      });
      const json = (await res.json().catch(() => null)) as { success?: boolean; likes?: number } | null;
      if (json?.success && typeof json.likes === 'number') {
        setLikes(json.likes);
        setLiked(true);
      }
    } catch {
      // Keep count unchanged on network error (no fake increments!)
    } finally {
      setBusy(false);
    }
  }

  return (
    <button
      type="button"
      className={`btn btn-sm ${liked ? 'btn-success' : 'btn-outline-success'}`}
      onClick={handleLike}
      disabled={busy}
      aria-label="Like"
      title="Like"
    >
      <BiHeart style={{ marginRight: 4 }} aria-hidden="true" />
      <span>{likes}</span>
    </button>
  );
}
