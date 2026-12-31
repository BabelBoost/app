type Child = Node | string | null | false;
type Props = Record<string, string | boolean | ((e: Event) => void) | undefined>;

/** Creates an element. Text always goes in as text, so feed data cannot inject markup. */
export function h<K extends keyof HTMLElementTagNameMap>(tag: K, props: Props = {}, ...children: Child[]): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  for (const [name, value] of Object.entries(props)) {
    if (typeof value === 'function') el.addEventListener(name.slice(2), value);
    else if (value === true) el.setAttribute(name, '');
    else if (typeof value === 'string') el.setAttribute(name, value);
  }
  el.append(...children.filter((c) => c !== null && c !== false));
  return el;
}
