/**
 * Generic form editor for the admin panel (runs in the browser).
 * Builds the form from a field definition (admin/forms.ts), edits a plain JSON copy of the section,
 * and hands the value back for saving. Limits (maxlength, counters, list sizes, price range) come from
 * lib/limits.ts — the same numbers the server enforces — so the owner hears about a limit while typing,
 * not when saving.
 */
import type { Field, SectionForm } from './forms';
import { LIMITS } from '../lib/limits';

export interface PhotoOption { key: string; thumb: string; alt: string }
type Obj = Record<string, any>;
type ListField = Extract<Field, { type: 'list' }>;

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, attrs: Record<string, any> = {}, ...children: (Node | string | null | undefined | false)[]) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === undefined || v === null || v === false) continue;
    if (k === 'class') n.className = v;
    else if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
    else if (k in n && typeof v !== 'string') (n as any)[k] = v;
    else n.setAttribute(k, v === true ? '' : String(v));
  }
  for (const c of children) if (c !== null && c !== undefined && c !== false) n.append(c);
  return n;
};

export const slugify = (s: string) =>
  s.toLowerCase()
    .replace(/ğ/g, 'g').replace(/ü/g, 'u').replace(/ş/g, 's').replace(/ı/g, 'i').replace(/ö/g, 'o').replace(/ç/g, 'c')
    .normalize('NFKD').replace(/[\u0300-\u036F]/g, '')
    .replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')
    .slice(0, LIMITS.categoryId).replace(/-+$/, '');

const money = new Intl.NumberFormat(document.documentElement.dataset.locale || 'en-US', {
  style: 'currency', currency: document.documentElement.dataset.currency || 'USD',
});
const priceText = (p: unknown) =>
  typeof p === 'number' ? money.format(p)
  : Array.isArray(p) && p.length ? p.map((s: Obj) => `${s.label} ${money.format(Number(s.price) || 0)}`).join(' · ')
  : '';

/** Number from an <input type=number>; keeps the last valid value while the field is half-typed. */
const readNumber = (input: HTMLInputElement, fallback: number) => (Number.isFinite(input.valueAsNumber) ? input.valueAsNumber : fallback);

/** Text input with maxlength and a counter that appears near the limit. */
function textInput(opts: { multiline?: boolean; type?: string; value: string; max: number; placeholder?: string; required?: boolean; mono?: boolean; label: string; onInput: (v: string) => void }) {
  const counter = el('span', { class: 'ed-count', 'aria-live': 'polite' });
  const input = (opts.multiline
    ? el('textarea', { class: 'ed-input', rows: 3, maxLength: opts.max, placeholder: opts.placeholder })
    : el('input', { class: `ed-input${opts.mono ? ' ed-input--mono' : ''}`, type: opts.type ?? 'text', maxLength: opts.max, placeholder: opts.placeholder, spellcheck: opts.mono ? 'false' : undefined, autocomplete: 'off' })) as HTMLInputElement | HTMLTextAreaElement;
  input.value = opts.value;
  if (opts.required) input.setAttribute('aria-required', 'true');
  const update = () => {
    const n = input.value.length;
    counter.textContent = n >= opts.max * 0.8 ? `${n} / ${opts.max}` : '';
    counter.dataset.state = n >= opts.max ? 'full' : '';
    input.toggleAttribute('data-empty', !!opts.required && !input.value.trim());
  };
  input.addEventListener('input', () => { update(); opts.onInput(input.value); });
  input.addEventListener('blur', () => input.classList.toggle('is-touched', true));
  update();
  return { input, counter };
}

export function mountEditor(root: HTMLElement, form: SectionForm, initial: unknown, photos: PhotoOption[], onChange: () => void) {
  const state: Obj = { value: structuredClone(initial) };
  const photoMap = new Map(photos.map((p) => [p.key, p]));

  /* ---------- single fields ---------- */
  function fieldRow(f: Field, input: Node, extra?: Node | null) {
    return el('div', { class: `ed-field ed-field--${f.type}${'wide' in f && f.wide ? ' ed-field--wide' : ''}` },
      f.type === 'checkbox' ? null : el('div', { class: 'ed-label-row' },
        el('label', { class: 'ed-label' }, f.label, 'required' in f && f.required ? el('span', { class: 'ed-req', 'aria-hidden': 'true' }, ' *') : null),
        extra ?? null),
      input,
      f.help ? el('p', { class: 'ed-help' }, f.help) : null,
    );
  }

  function renderField(f: Field, obj: Obj, onTitle?: () => void): HTMLElement {
    const set = (v: unknown) => { if (v === undefined) delete obj[f.key]; else obj[f.key] = v; onChange(); onTitle?.(); };
    switch (f.type) {
      case 'text': case 'url': case 'textarea': {
        const { input, counter } = textInput({
          multiline: f.type === 'textarea', type: f.type === 'url' ? 'url' : 'text', value: obj[f.key] ?? '', max: f.max,
          placeholder: f.placeholder, required: f.required, mono: f.mono, label: f.label, onInput: (v) => set(v),
        });
        input.dataset.key = f.key;
        return fieldRow(f, input, counter);
      }
      case 'date': case 'time': {
        const inp = el('input', { class: 'ed-input', type: f.type, value: obj[f.key] ?? '', min: f.type === 'date' ? '2000-01-01' : undefined, max: f.type === 'date' ? '2100-12-31' : undefined,
          oninput: (e: Event) => set((e.target as HTMLInputElement).value) });
        if (f.required) inp.setAttribute('aria-required', 'true');
        return fieldRow(f, inp);
      }
      case 'checkbox': {
        const cb = el('input', { type: 'checkbox', checked: !!obj[f.key], onchange: (e: Event) => set((e.target as HTMLInputElement).checked || undefined) });
        return fieldRow(f, el('label', { class: 'ed-check' }, cb, el('span', {}, f.label)));
      }
      case 'select': {
        const sel = el('select', { class: 'ed-input', onchange: (e: Event) => set((e.target as HTMLSelectElement).value) },
          ...f.options.map((o) => el('option', { value: o.value, selected: obj[f.key] === o.value }, o.label)));
        return fieldRow(f, sel);
      }
      case 'multi': {
        const current = new Set<string>(obj[f.key] ?? []);
        const box = el('div', { class: 'ed-chips' }, ...f.options.map((o) =>
          el('label', { class: 'ed-chip' },
            el('input', { type: 'checkbox', checked: current.has(o.value), onchange: (e: Event) => {
              (e.target as HTMLInputElement).checked ? current.add(o.value) : current.delete(o.value);
              set(f.options.map((x) => x.value).filter((v) => current.has(v)));
            } }),
            el('span', {}, o.label))));
        return fieldRow(f, box);
      }
      case 'photo': {
        const img = el('img', { class: 'ed-photo__img', alt: '' }) as HTMLImageElement;
        const show = (k?: string) => {
          const p = k ? photoMap.get(k) : undefined;
          img.hidden = !p;
          if (p) { img.src = p.thumb; img.title = p.alt; }
        };
        const sel = el('select', { class: 'ed-input', onchange: (e: Event) => { const v = (e.target as HTMLSelectElement).value; set(v || undefined); show(v); } },
          f.required ? null : el('option', { value: '' }, '— No photo —'),
          ...photos.map((p) => el('option', { value: p.key, selected: obj[f.key] === p.key }, `${p.key} — ${p.alt.slice(0, 50)}`)));
        show(obj[f.key]);
        return fieldRow(f, el('div', { class: 'ed-photo' }, img, sel));
      }
      case 'price': return renderPrice(f, obj, onTitle);
      case 'ranges': return renderRanges(f, obj);
      case 'group': {
        const inner = (obj[f.key] ??= {});
        return el('fieldset', { class: 'ed-group' },
          f.label ? el('legend', { class: 'ed-legend' }, f.label) : null,
          f.help ? el('p', { class: 'ed-help' }, f.help) : null,
          el('div', { class: 'ed-grid' }, ...f.fields.map((x) => renderField(x, inner))));
      }
      case 'list': return renderList(f, obj);
    }
  }

  /* ---------- price: one price or sizes ---------- */
  function moneyInput(value: number, label: string, onValue: (n: number) => void) {
    const inp = el('input', { class: 'ed-input ed-input--money', type: 'number', inputMode: 'decimal', min: 0, max: LIMITS.priceMax, step: 0.01, value: value ?? 0, 'aria-label': label }) as HTMLInputElement;
    inp.addEventListener('input', () => {
      const n = readNumber(inp, value);
      inp.toggleAttribute('data-invalid', n < 0 || n > LIMITS.priceMax);
      onValue(Math.min(Math.max(n, 0), LIMITS.priceMax));
    });
    return inp;
  }

  function renderPrice(f: Field, obj: Obj, onTitle?: () => void) {
    const wrap = el('div', { class: 'ed-price' });
    const changed = () => { onChange(); onTitle?.(); draw(); };
    const draw = () => {
      wrap.replaceChildren();
      const multi = Array.isArray(obj[f.key]);
      wrap.append(el('div', { class: 'ed-seg', role: 'group', 'aria-label': 'Price type' },
        el('button', { type: 'button', class: !multi ? 'is-on' : '', 'aria-pressed': String(!multi), onclick: () => { if (multi) { obj[f.key] = Number(obj[f.key][0]?.price) || 0; changed(); } } }, 'One price'),
        el('button', { type: 'button', class: multi ? 'is-on' : '', 'aria-pressed': String(multi), onclick: () => { if (!multi) { const p = Number(obj[f.key]) || 0; obj[f.key] = [{ label: 'Small', price: p }, { label: 'Large', price: p }]; changed(); } } }, 'By size')));
      if (!multi) {
        wrap.append(moneyInput(obj[f.key], f.label, (n) => { obj[f.key] = n; onChange(); onTitle?.(); }));
        return;
      }
      const sizes: Obj[] = obj[f.key];
      sizes.forEach((s, i) => {
        const { input } = textInput({ value: s.label, max: LIMITS.sizeLabel, placeholder: 'Size', required: true, label: 'Size name', onInput: (v) => { s.label = v; onChange(); onTitle?.(); } });
        input.setAttribute('aria-label', 'Size name');
        wrap.append(el('div', { class: 'ed-size' },
          input,
          moneyInput(s.price, `${s.label || 'Size'} price`, (n) => { s.price = n; onChange(); onTitle?.(); }),
          el('button', { type: 'button', class: 'ed-icon-btn', 'aria-label': 'Remove size', title: 'Remove size', disabled: sizes.length <= 1, onclick: () => { sizes.splice(i, 1); changed(); } }, '✕')));
      });
      if (sizes.length < LIMITS.sizes) wrap.append(el('button', { type: 'button', class: 'ed-add ed-add--small', onclick: () => { sizes.push({ label: '', price: 0 }); changed(); } }, '+ Add size'));
    };
    draw();
    return fieldRow(f, wrap);
  }

  /* ---------- opening hours: list of open–close ranges ---------- */
  function renderRanges(f: Extract<Field, { type: 'ranges' }>, obj: Obj) {
    const wrap = el('div', { class: 'ed-ranges' });
    const draw = () => {
      const list: Obj[] = (obj[f.key] ??= []);
      wrap.replaceChildren();
      if (!list.length) wrap.append(el('span', { class: 'ed-closed' }, 'Closed'));
      list.forEach((r, i) => {
        const check = () => row.toggleAttribute('data-invalid', !!r.open && !!r.close && r.close <= r.open);
        const row = el('div', { class: 'ed-range' },
          el('input', { class: 'ed-input', type: 'time', value: r.open, 'aria-label': `${f.label} opens`, oninput: (e: Event) => { r.open = (e.target as HTMLInputElement).value; check(); onChange(); } }),
          el('span', { 'aria-hidden': 'true' }, '–'),
          el('input', { class: 'ed-input', type: 'time', value: r.close, 'aria-label': `${f.label} closes`, oninput: (e: Event) => { r.close = (e.target as HTMLInputElement).value; check(); onChange(); } }),
          el('button', { type: 'button', class: 'ed-icon-btn', 'aria-label': 'Remove time range', title: 'Remove', onclick: () => { list.splice(i, 1); onChange(); draw(); } }, '✕'));
        check();
        wrap.append(row);
      });
      if (list.length < f.max) wrap.append(el('button', { type: 'button', class: 'ed-add ed-add--small', onclick: () => { const last = list[list.length - 1]; list.push(last ? { open: last.close, close: last.close < '22:00' ? '22:00' : '23:59' } : { open: '08:00', close: '17:00' }); onChange(); draw(); } }, list.length ? '+ Add range' : '+ Open'));
    };
    draw();
    return fieldRow(f, wrap);
  }

  /* ---------- lists of cards (sections, dishes, events…) ---------- */
  function renderList(f: ListField, obj: Obj) {
    const list: Obj[] = (obj[f.key] ??= []);
    const box = el('div', { class: 'ed-list' });
    const cards = el('div', { class: 'ed-cards' });
    const count = el('span', { class: 'ed-list__count' });
    const addBtn = el('button', { type: 'button', class: 'ed-add', onclick: () => {
      if (list.length >= f.max) return;
      list.push(structuredClone(f.blank)); onChange(); draw(list.length - 1);
      const last = cards.lastElementChild as HTMLElement | null;
      last?.scrollIntoView({ block: 'center', behavior: 'smooth' });
      last?.querySelector<HTMLElement>('input, textarea')?.focus({ preventScroll: true });
    } }, `+ Add ${f.itemLabel}`) as HTMLButtonElement;
    const limitNote = el('p', { class: 'ed-help' });
    let query = '';

    const summaryText = (item: Obj) =>
      f.summary === 'price' ? priceText(item.price)
      : f.summary === 'date' ? [item.date, item.start].filter(Boolean).join(' ')
      : '';

    const refreshCount = () => {
      count.textContent = `${list.length} / ${f.max}`;
      const full = list.length >= f.max;
      addBtn.hidden = full;
      limitNote.textContent = full ? `Limit reached: ${f.max} ${f.itemLabel}s max. Remove one to add another.` : '';
    };

    const draw = (openIndex?: number) => {
      cards.replaceChildren();
      list.forEach((item, i) => {
        const title = el('span', { class: 'ed-card__title' });
        const meta = el('span', { class: 'ed-card__meta' });
        const flags = el('span', { class: 'ed-card__flags' });
        const body = el('div', { class: 'ed-grid' });
        const card = el('details', { class: 'ed-card', open: openIndex === i || !f.collapsed || undefined });
        const updateTitle = () => {
          title.textContent = String(item[f.titleKey] ?? '').trim() || `New ${f.itemLabel}`;
          meta.textContent = summaryText(item);
          flags.replaceChildren(...[
            item.hidden ? el('span', { class: 'ed-flag ed-flag--off' }, 'Hidden') : null,
            item.new ? el('span', { class: 'ed-flag' }, 'New') : null,
            item.featured ? el('span', { class: 'ed-flag' }, 'Favorite') : null,
            Array.isArray(item.items) ? el('span', { class: 'ed-flag ed-flag--soft' }, `${item.items.length} dishes`) : null,
          ].filter(Boolean) as Node[]);
          card.dataset.search = `${item[f.titleKey] ?? ''} ${item.description ?? ''}`.toLowerCase();
        };
        const move = (to: number) => { const [x] = list.splice(i, 1); list.splice(to, 0, x); onChange(); draw(to); };
        // Fill the web address from the name while it is empty or still the automatic one.
        const onTitle = () => {
          if ('id' in item) {
            const idInput = body.querySelector<HTMLInputElement>('[data-key="id"]');
            const slug = slugify(item.name ?? '');
            // Only when it actually changes: the input event below calls back into this function.
            if (idInput && (!item.id || item.__auto === item.id) && slug !== item.id) {
              item.id = item.__auto = slug;
              idInput.value = slug;
              idInput.dispatchEvent(new Event('input'));
            }
          }
          updateTitle();
        };
        for (const x of f.fields) body.append(renderField(x, item, onTitle));
        card.append(
          el('summary', { class: 'ed-card__head' },
            el('span', { class: 'ed-card__chev', 'aria-hidden': 'true' }, '›'),
            title, flags, meta),
          el('div', { class: 'ed-card__body' },
            body,
            el('div', { class: 'ed-card__tools' },
              el('button', { type: 'button', class: 'ed-tool', disabled: i === 0, onclick: () => move(i - 1) }, '↑ Move up'),
              el('button', { type: 'button', class: 'ed-tool', disabled: i === list.length - 1, onclick: () => move(i + 1) }, '↓ Move down'),
              list.length < f.max && el('button', { type: 'button', class: 'ed-tool', onclick: () => {
                const copy = structuredClone(item);
                const t = String(copy[f.titleKey] ?? '');
                if (t) copy[f.titleKey] = `${t} (copy)`.slice(0, LIMITS.name);
                if ('id' in copy) { copy.id = ''; delete copy.__auto; }
                list.splice(i + 1, 0, copy); onChange(); draw(i + 1);
              } }, 'Duplicate'),
              el('button', { type: 'button', class: 'ed-tool ed-tool--danger', onclick: () => {
                if (!confirm(`Delete "${item[f.titleKey] || f.itemLabel}"? You can still undo by not saving, or with "Undo last save" afterwards.`)) return;
                list.splice(i, 1); onChange(); draw();
              } }, 'Delete'))));
        updateTitle();
        cards.append(card);
      });
      refreshCount();
      applySearch();
    };

    const applySearch = () => {
      const q = query.trim().toLowerCase();
      cards.querySelectorAll<HTMLDetailsElement>(':scope > .ed-card').forEach((c) => {
        const hit = !q || (c.dataset.search ?? '').includes(q);
        c.hidden = !hit;
        if (q && hit) c.open = true;
      });
    };

    box.append(
      el('div', { class: 'ed-list__head' },
        el('h2', { class: 'ed-list__title' }, f.label, ' ', count),
        f.searchable && el('input', { class: 'ed-input ed-search', type: 'search', maxLength: 80, placeholder: `Search ${f.label.toLowerCase()}…`, 'aria-label': `Search ${f.label.toLowerCase()}`,
          oninput: (e: Event) => { query = (e.target as HTMLInputElement).value; applySearch(); } })),
      ...(f.help ? [el('p', { class: 'ed-help' }, f.help)] : []),
      cards,
      addBtn,
      limitNote,
    );
    draw();
    return box;
  }

  root.replaceChildren(renderField(form.root, state));

  /** Current value, without editor-only helper keys. */
  return () => JSON.parse(JSON.stringify(state.value, (k, v) => (k === '__auto' ? undefined : v)));
}

/** Turns a validation path like "3.items.2.price" into "Breakfast › Pancakes › Price". */
export function describePath(form: SectionForm, path: string, data: unknown): string {
  const parts = path.split('.').filter(Boolean);
  const out: string[] = [];
  let field: Field | undefined = form.root;
  let value: any = data;
  for (const p of parts) {
    if (!field) break;
    if (field.type === 'list' && /^\d+$/.test(p)) {
      value = value?.[Number(p)];
      out.push(String(value?.[field.titleKey] ?? '').trim() || `${field.itemLabel} ${Number(p) + 1}`);
      continue;
    }
    if (field.type === 'list' || field.type === 'group') {
      const next: Field | undefined = field.fields.find((x) => x.key === p);
      if (next) { if (next.label) out.push(next.label); field = next; value = value?.[p]; continue; }
    }
    // Inside a price (sizes) or time ranges: show the row number.
    if (/^\d+$/.test(p)) out.push(`#${Number(p) + 1}`);
    field = undefined;
  }
  return out.join(' › ') || 'General';
}
