'use client';

import { useState } from 'react';
import { EditorContent, useEditor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Link from '@tiptap/extension-link';
import Image from '@tiptap/extension-image';
import { TableKit } from '@tiptap/extension-table';

export function TipTapEditor({
  name,
  initialHtml = '',
  minHeight = 220,
}: {
  name: string;
  initialHtml?: string | null;
  minHeight?: number;
}) {
  const initial = initialHtml ?? '';
  const [html, setHtml] = useState(initial);

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({
        heading: { levels: [2, 3, 4] },
        link: false,
      }),
      Link.configure({
        openOnClick: false,
        autolink: true,
        defaultProtocol: 'https',
      }),
      Image,
      TableKit,
    ],
    content: initial || '<p></p>',
    onUpdate: ({ editor: ed }) => {
      setHtml(ed.getHTML());
    },
  });

  return (
    <div className="tiptap-shell">
      <input type="hidden" name={name} value={html} />
      <div className="tiptap-toolbar" role="toolbar" aria-label="Rich text formatting">
        <button type="button" className={`btn btn-sm ${editor?.isActive('bold') ? 'btn-primary' : 'btn-light'}`} onClick={() => editor?.chain().focus().toggleBold().run()} disabled={!editor}>
          Bold
        </button>
        <button type="button" className={`btn btn-sm ${editor?.isActive('italic') ? 'btn-primary' : 'btn-light'}`} onClick={() => editor?.chain().focus().toggleItalic().run()} disabled={!editor}>
          Italic
        </button>
        <button type="button" className={`btn btn-sm ${editor?.isActive('strike') ? 'btn-primary' : 'btn-light'}`} onClick={() => editor?.chain().focus().toggleStrike().run()} disabled={!editor}>
          Strike
        </button>
        <button type="button" className={`btn btn-sm ${editor?.isActive('heading', { level: 2 }) ? 'btn-primary' : 'btn-light'}`} onClick={() => editor?.chain().focus().toggleHeading({ level: 2 }).run()} disabled={!editor}>
          H2
        </button>
        <button type="button" className={`btn btn-sm ${editor?.isActive('heading', { level: 3 }) ? 'btn-primary' : 'btn-light'}`} onClick={() => editor?.chain().focus().toggleHeading({ level: 3 }).run()} disabled={!editor}>
          H3
        </button>
        <button type="button" className={`btn btn-sm ${editor?.isActive('bulletList') ? 'btn-primary' : 'btn-light'}`} onClick={() => editor?.chain().focus().toggleBulletList().run()} disabled={!editor}>
          List
        </button>
        <button type="button" className={`btn btn-sm ${editor?.isActive('orderedList') ? 'btn-primary' : 'btn-light'}`} onClick={() => editor?.chain().focus().toggleOrderedList().run()} disabled={!editor}>
          Numbered List
        </button>
        <button type="button" className={`btn btn-sm ${editor?.isActive('blockquote') ? 'btn-primary' : 'btn-light'}`} onClick={() => editor?.chain().focus().toggleBlockquote().run()} disabled={!editor}>
          Quote
        </button>
        <button
          type="button"
          className="btn btn-sm btn-light"
          disabled={!editor}
          onClick={() => {
            if (!editor) return;
            const prev = editor.getAttributes('link').href as string | undefined;
            const url = window.prompt('Link URL', prev ?? 'https://');
            if (url === null) return;
            if (url.trim() === '') {
              editor.chain().focus().extendMarkRange('link').unsetLink().run();
              return;
            }
            if (!/^(https?:\/\/|mailto:)/i.test(url.trim())) return;
            editor.chain().focus().extendMarkRange('link').setLink({ href: url.trim() }).run();
          }}
        >
          Link
        </button>
        <button
          type="button"
          className="btn btn-sm btn-light"
          disabled={!editor}
          onClick={() => {
            if (!editor) return;
            const url = window.prompt('Image URL', 'https://');
            if (!url || !/^https?:\/\//i.test(url.trim())) return;
            editor.chain().focus().setImage({ src: url.trim() }).run();
          }}
        >
          Image URL
        </button>
        <button type="button" className="btn btn-sm btn-light" disabled={!editor} onClick={() => editor?.chain().focus().undo().run()}>
          Undo
        </button>
        <button type="button" className="btn btn-sm btn-light" disabled={!editor} onClick={() => editor?.chain().focus().redo().run()}>
          Redo
        </button>
      </div>
      <div style={{ minHeight }}>
        <EditorContent editor={editor} className="tiptap-content" style={{ minHeight }} />
      </div>
    </div>
  );
}
