/**
 * A tiny, dependency free html templating helper for server-side rendering.
 * Every interpolated value is html escaped unless it is itself the output of html``,
 * so data from the database or the request can never inject markup.
 */
export class SafeHtml {
  constructor(public readonly value: string) {}
  toString(): string {
    return this.value;
  }
}

const entities: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

export function escapeHtml(value: unknown): string {
  return String(value).replace(/[&<>"']/g, (char) => entities[char]);
}

function render(value: unknown): string {
  if (value === undefined || value === null || value === false) return '';
  if (value instanceof SafeHtml) return value.value;
  if (Array.isArray(value)) return value.map(render).join('');
  return escapeHtml(value);
}

export function html(
  strings: TemplateStringsArray,
  ...values: unknown[]
): SafeHtml {
  return new SafeHtml(
    strings.reduce(
      (output, string, i) =>
        output + string + (i < values.length ? render(values[i]) : ''),
      '',
    ),
  );
}
