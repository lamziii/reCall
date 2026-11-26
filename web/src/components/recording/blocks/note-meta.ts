/**
 * NoteMeta — meeting metadata on note blocks.
 *
 *  - `ts`  (seconds): the meeting time a block was first written. Stamped automatically while a
 *          recording is live (only when `getElapsed()` returns a number), shown as a faint trailing
 *          time you can click to jump to that moment after the meeting.
 *  - `tag` (decision | task | question | important): what the note is about, shown as a coloured
 *          chip at the start of the line. Set from quick capture, the slash menu, or Mod+Enter.
 *
 * Both are plain node attributes, so they persist in the stored Tiptap JSON and reach the AI through
 * notesForAi() ("[12:34] Decision: …"). Only top-level paragraphs/headings and list/to-do items carry
 * them — never paragraphs inside tables, callouts or tabs.
 */
import { Extension, type CommandProps } from '@tiptap/core'
import { Plugin, PluginKey, type EditorState, type Transaction } from '@tiptap/pm/state'
import { Decoration, DecorationSet } from '@tiptap/pm/view'
import type { Node as PMNode } from '@tiptap/pm/model'
import { NOTE_TAG_LABEL, formatStamp, isNoteTag, type NoteTag } from '@/data/active-session/notes-doc'

const ITEM_TYPES = new Set(['listItem', 'taskItem'])
const TOP_TYPES = new Set(['paragraph', 'heading'])
const META_TYPES = ['paragraph', 'heading', 'listItem', 'taskItem']

export const SEEK_EVENT = 'recall:seek'

export interface NoteMetaOptions {
  /** Current meeting time, or null when not recording (then nothing new gets stamped). */
  getElapsed: () => number | null
  /** Whether to render the trailing time on stamped blocks. */
  showStamps: () => boolean
}

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    noteMeta: {
      /** Toggles a tag on the block the cursor is in (same tag again clears it). */
      toggleNoteTag: (tag: NoteTag) => ReturnType
    }
  }
}

/** Whether this node at this parent carries meeting metadata. */
function carriesMeta(node: PMNode, parent: PMNode | null): boolean {
  if (ITEM_TYPES.has(node.type.name)) return true
  return TOP_TYPES.has(node.type.name) && parent?.type.name === 'doc'
}

/** The block the selection sits in that can carry a tag (innermost list item, else top-level block). */
function metaTarget(state: EditorState): { node: PMNode; pos: number } | null {
  const { $from } = state.selection
  for (let d = $from.depth; d > 0; d--) {
    const node = $from.node(d)
    const parent = $from.node(d - 1)
    if (carriesMeta(node, parent)) return { node, pos: $from.before(d) }
  }
  return null
}

const stampKey = new PluginKey('noteMetaStamp')
const decoKey = new PluginKey('noteMetaDeco')

export const NoteMeta = Extension.create<NoteMetaOptions>({
  name: 'noteMeta',

  addOptions() {
    return { getElapsed: () => null, showStamps: () => true }
  },

  addGlobalAttributes() {
    return [
      {
        types: META_TYPES,
        attributes: {
          // keepOnSplit: false — pressing Enter starts a fresh line: it gets its own time when you
          // type in it, and no tag (Tiptap copies attributes to the new block by default).
          ts: {
            default: null,
            keepOnSplit: false,
            parseHTML: (el) => {
              const v = Number(el.getAttribute('data-ts'))
              return Number.isFinite(v) && el.hasAttribute('data-ts') ? v : null
            },
            renderHTML: (attrs) => (typeof attrs.ts === 'number' ? { 'data-ts': String(attrs.ts) } : {}),
          },
          tag: {
            default: null,
            keepOnSplit: false,
            parseHTML: (el) => {
              const v = el.getAttribute('data-tag')
              return isNoteTag(v) ? v : null
            },
            renderHTML: (attrs) => (isNoteTag(attrs.tag) ? { 'data-tag': attrs.tag } : {}),
          },
        },
      },
    ]
  },

  addCommands() {
    return {
      toggleNoteTag:
        (tag: NoteTag) =>
        ({ state, tr, dispatch }: CommandProps) => {
          const target = metaTarget(state)
          if (!target) return false
          if (dispatch) {
            const next = target.node.attrs.tag === tag ? null : tag
            const elapsed = this.options.getElapsed()
            const ts = target.node.attrs.ts ?? (typeof elapsed === 'number' ? elapsed : null)
            tr.setNodeMarkup(target.pos, undefined, { ...target.node.attrs, tag: next, ts })
          }
          return true
        },
    }
  },

  addKeyboardShortcuts() {
    return {
      // Mod+Shift+1..4 tag the current line; the same shortcut again clears it.
      'Mod-Shift-1': () => this.editor.commands.toggleNoteTag('decision'),
      'Mod-Shift-2': () => this.editor.commands.toggleNoteTag('task'),
      'Mod-Shift-3': () => this.editor.commands.toggleNoteTag('question'),
      'Mod-Shift-4': () => this.editor.commands.toggleNoteTag('important'),
    }
  },

  addProseMirrorPlugins() {
    const options = this.options

    // Stamp a block the first time it gets text while recording.
    const stamp = new Plugin({
      key: stampKey,
      appendTransaction(transactions, _old, state) {
        if (!transactions.some((t) => t.docChanged)) return null
        const elapsed = options.getElapsed()
        if (typeof elapsed !== 'number') return null
        let tr: Transaction | null = null
        state.doc.descendants((node, pos, parent) => {
          if (!carriesMeta(node, parent)) return node.type.name !== 'paragraph' && node.type.name !== 'heading'
          if (node.attrs.ts == null && node.textContent.trim()) {
            tr = (tr ?? state.tr).setNodeMarkup(pos, undefined, { ...node.attrs, ts: elapsed })
          }
          return ITEM_TYPES.has(node.type.name) // descend into list items for nested items
        })
        if (tr) (tr as Transaction).setMeta('addToHistory', false)
        return tr
      },
    })

    // Render tag chips (line start) and stamps (line end).
    const deco = new Plugin({
      key: decoKey,
      props: {
        decorations(state) {
          const decos: Decoration[] = []
          const showStamps = options.showStamps()
          state.doc.descendants((node, pos, parent) => {
            if (!carriesMeta(node, parent)) return node.type.name !== 'paragraph' && node.type.name !== 'heading'
            const tag = node.attrs.tag
            const ts = node.attrs.ts
            // Inline positions: inside the block itself, or inside a list item's first paragraph.
            const isItem = ITEM_TYPES.has(node.type.name)
            const first = isItem ? node.firstChild : node
            const start = isItem ? pos + 2 : pos + 1
            const end = isItem && first ? pos + 1 + first.nodeSize - 1 : pos + node.nodeSize - 1
            if (isNoteTag(tag) && !(isItem && tag === 'task' && node.type.name === 'taskItem')) {
              decos.push(
                Decoration.widget(
                  start,
                  () => {
                    const chip = document.createElement('span')
                    chip.className = 'recall-note-tag'
                    chip.dataset.tag = tag
                    chip.contentEditable = 'false'
                    chip.textContent = NOTE_TAG_LABEL[tag]
                    return chip
                  },
                  { side: -1, key: `tag-${tag}`, ignoreSelection: true },
                ),
              )
            }
            if (showStamps && typeof ts === 'number' && first && first.textContent.trim()) {
              decos.push(
                Decoration.widget(
                  end,
                  (view) => {
                    const b = view.dom.ownerDocument.createElement('button')
                    b.type = 'button'
                    b.className = 'recall-note-ts'
                    b.contentEditable = 'false'
                    b.textContent = formatStamp(ts)
                    b.title = `Written at ${formatStamp(ts)} — jump to this moment`
                    b.addEventListener('mousedown', (e) => e.preventDefault())
                    b.addEventListener('click', () => {
                      view.dom.ownerDocument.defaultView?.dispatchEvent(new CustomEvent(SEEK_EVENT, { detail: { seconds: ts } }))
                    })
                    return b
                  },
                  { side: 1, key: `ts-${ts}`, ignoreSelection: true },
                ),
              )
            }
            return isItem
          })
          return DecorationSet.create(state.doc, decos)
        },
      },
    })

    return [stamp, deco]
  },
})
