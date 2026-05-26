/**
 * Block Kit element / block builder helpers.
 *
 * Thin constructors that produce the JSON shapes EmDash's admin
 * renderer expects (header, section, divider, context, etc.). Same
 * shapes the contact-form plugin uses — kept locally so we don't
 * cross-depend.
 */

export type Block = Record<string, unknown>;

export function header(text: string): Block {
  return { type: "header", text };
}

export function section(text: string): Block {
  return { type: "section", text };
}

export function divider(): Block {
  return { type: "divider" };
}

export function context(text: string): Block {
  return { type: "context", text };
}
