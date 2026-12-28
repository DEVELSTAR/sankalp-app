import React, { useEffect, useRef, useState } from 'react';
import {
  Bold,
  Code,
  Heading1,
  Heading2,
  Italic,
  Link as LinkIcon,
  List,
  ListOrdered,
  Quote,
  Redo2,
  RemoveFormatting,
  Strikethrough,
  Underline,
  Undo2,
} from 'lucide-react';
import { sanitizeRichHtml } from '../lib/richText';

interface RichTextEditorProps {
  value: string;
  noteKey: string | number;
  onChange: (html: string) => void;
  placeholder?: string;
}

export default function RichTextEditor({
  value,
  noteKey,
  onChange,
  placeholder = 'Write your note here...',
}: RichTextEditorProps) {
  const editorRef = useRef<HTMLDivElement>(null);
  const [activeFormats, setActiveFormats] = useState<Record<string, boolean>>({});

  // Sync DOM only when loading a different note / resetting externally
  useEffect(() => {
    const el = editorRef.current;
    if (!el) return;
    const clean = sanitizeRichHtml(value);
    if (el.innerHTML !== clean) {
      el.innerHTML = clean;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [noteKey]);

  function refreshActiveState() {
    try {
      setActiveFormats({
        bold: document.queryCommandState('bold'),
        italic: document.queryCommandState('italic'),
        underline: document.queryCommandState('underline'),
        strikeThrough: document.queryCommandState('strikeThrough'),
        insertUnorderedList: document.queryCommandState('insertUnorderedList'),
        insertOrderedList: document.queryCommandState('insertOrderedList'),
      });
    } catch {
      // Ignore queryCommandState errors when selection is outside editor
    }
  }

  useEffect(() => {
    const handleSelectionChange = () => {
      const el = editorRef.current;
      const sel = window.getSelection();
      if (!el || !sel || !sel.anchorNode) return;
      if (el.contains(sel.anchorNode)) {
        refreshActiveState();
      }
    };
    document.addEventListener('selectionchange', handleSelectionChange);
    return () => document.removeEventListener('selectionchange', handleSelectionChange);
  }, []);

  function emitChange() {
    if (!editorRef.current) return;
    onChange(editorRef.current.innerHTML);
    refreshActiveState();
  }

  function exec(command: string, commandValue?: string) {
    editorRef.current?.focus();
    document.execCommand(command, false, commandValue);
    emitChange();
  }

  function toggleInlineCode() {
    editorRef.current?.focus();
    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0) return;
    const range = sel.getRangeAt(0);
    const parentEl =
      sel.anchorNode?.nodeType === Node.ELEMENT_NODE
        ? (sel.anchorNode as HTMLElement)
        : sel.anchorNode?.parentElement;

    if (parentEl?.closest('code')) {
      const codeEl = parentEl.closest('code')!;
      const text = document.createTextNode(codeEl.textContent || '');
      codeEl.replaceWith(text);
      emitChange();
      return;
    }

    const selectedText = range.toString();
    if (!selectedText) return;
    const code = document.createElement('code');
    code.textContent = selectedText;
    range.deleteContents();
    range.insertNode(code);
    range.setStartAfter(code);
    range.collapse(true);
    sel.removeAllRanges();
    sel.addRange(range);
    emitChange();
  }

  function insertLink() {
    editorRef.current?.focus();
    const url = window.prompt('Enter URL (https://...):', 'https://');
    if (!url) return;
    const trimmed = url.trim();
    if (!/^(https?:|mailto:|\/)/i.test(trimmed)) return;
    exec('createLink', trimmed);
  }

  function toolbarBtn(
    label: string,
    icon: React.ReactNode,
    onClick: () => void,
    isActive = false
  ) {
    return (
      <button
        type="button"
        title={label}
        aria-label={label}
        onMouseDown={(e) => e.preventDefault()}
        onClick={onClick}
        className="w-8 h-8 rounded-lg flex items-center justify-center transition-colors shrink-0"
        style={
          isActive
            ? { backgroundColor: 'var(--accent-soft)', color: 'var(--accent)' }
            : { color: 'var(--text-muted)' }
        }
      >
        {icon}
      </button>
    );
  }

  return (
    <div
      className="rounded-xl border overflow-hidden flex flex-col"
      style={{
        backgroundColor: 'var(--bg-subtle)',
        borderColor: 'var(--border-soft)',
      }}
    >
      {/* Formatting Toolbar */}
      <div
        className="px-2.5 py-2 border-b flex flex-wrap items-center gap-1"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-soft)',
        }}
      >
        {toolbarBtn('Heading 1', <Heading1 className="w-4 h-4" />, () =>
          exec('formatBlock', '<h1>')
        )}
        {toolbarBtn('Heading 2', <Heading2 className="w-4 h-4" />, () =>
          exec('formatBlock', '<h2>')
        )}
        <button
          type="button"
          title="Normal paragraph"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => exec('formatBlock', '<p>')}
          className="px-2 h-8 rounded-lg text-xs font-semibold muted-text hover:opacity-100"
        >
          P
        </button>

        <span
          className="w-px h-5 mx-1"
          style={{ backgroundColor: 'var(--border-soft)' }}
        />

        {toolbarBtn(
          'Bold (Ctrl+B)',
          <Bold className="w-4 h-4" />,
          () => exec('bold'),
          activeFormats.bold
        )}
        {toolbarBtn(
          'Italic (Ctrl+I)',
          <Italic className="w-4 h-4" />,
          () => exec('italic'),
          activeFormats.italic
        )}
        {toolbarBtn(
          'Underline (Ctrl+U)',
          <Underline className="w-4 h-4" />,
          () => exec('underline'),
          activeFormats.underline
        )}
        {toolbarBtn(
          'Strikethrough',
          <Strikethrough className="w-4 h-4" />,
          () => exec('strikeThrough'),
          activeFormats.strikeThrough
        )}
        {toolbarBtn('Inline Code', <Code className="w-4 h-4" />, toggleInlineCode)}

        <span
          className="w-px h-5 mx-1"
          style={{ backgroundColor: 'var(--border-soft)' }}
        />

        {toolbarBtn(
          'Bullet List',
          <List className="w-4 h-4" />,
          () => exec('insertUnorderedList'),
          activeFormats.insertUnorderedList
        )}
        {toolbarBtn(
          'Numbered List',
          <ListOrdered className="w-4 h-4" />,
          () => exec('insertOrderedList'),
          activeFormats.insertOrderedList
        )}
        {toolbarBtn('Quote', <Quote className="w-4 h-4" />, () =>
          exec('formatBlock', '<blockquote>')
        )}
        {toolbarBtn('Insert Link', <LinkIcon className="w-4 h-4" />, insertLink)}

        <span
          className="w-px h-5 mx-1"
          style={{ backgroundColor: 'var(--border-soft)' }}
        />

        {toolbarBtn('Clear Formatting', <RemoveFormatting className="w-4 h-4" />, () =>
          exec('removeFormat')
        )}
        {toolbarBtn('Undo', <Undo2 className="w-4 h-4" />, () => exec('undo'))}
        {toolbarBtn('Redo', <Redo2 className="w-4 h-4" />, () => exec('redo'))}
      </div>

      {/* Editable Rich Content Canvas */}
      <div
        ref={editorRef}
        contentEditable
        suppressContentEditableWarning
        data-placeholder={placeholder}
        onInput={emitChange}
        onBlur={emitChange}
        onKeyUp={refreshActiveState}
        onMouseUp={refreshActiveState}
        className="rich-content min-h-[340px] max-h-[60vh] overflow-y-auto px-5 py-4 text-sm focus:outline-none"
        style={{ backgroundColor: 'var(--bg-surface)' }}
      />
    </div>
  );
}
