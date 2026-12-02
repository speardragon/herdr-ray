// Path math: pure functions only, nothing imported from herdr.

/** The text without any whitespace (spaces, tabs, newlines). */
export function removeWhitespace(text) {
  return (text ?? "").replace(/\s+/g, "");
}

const unquote = (text) => {
  const m = /^(["'])(.*)\1$/.exec(text);
  return m ? m[2] : text;
};

const join = (base, rest) => `${base.replace(/\/+$/, "")}/${rest.replace(/^\.\//, "")}`;

/**
 * The path to open. Empty input: the default place (defaultDir), else home.
 * "~" is home; a relative path is taken from the default place.
 */
export function resolveTarget(input, defaultDir, home) {
  const base = defaultDir || home || "/";
  const text = unquote((input ?? "").trim());
  if (!text) return base;
  if (text === "~") return home || base;
  if (text.startsWith("~/")) return join(home || base, text.slice(2));
  if (text.startsWith("/")) return text;
  return join(base, text);
}
