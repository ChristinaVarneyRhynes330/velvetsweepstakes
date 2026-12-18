// Non-financial, private in-memory persona draft. No persistence or game coupling.
export const PERSONA_VERSION = 1;
export const ERA_OPTIONS = Object.freeze([
  "unspecified", "historical", "golden-age", "modern-vintage", "retro-future", "imagined-future", "mixed"
]);
export const ATTIRE_OPTIONS = Object.freeze([
  "unspecified", "tailored", "silk", "velvet", "metallic", "crystal", "botanical", "eclectic"
]);
const fields = Object.freeze({displayName: 80, description: 400, caption: 160});
const allowed = new Set(["version", ...Object.keys(fields), "era", "attire"]);
const plain = value => value !== null && typeof value === "object" &&
  [Object.prototype, null].includes(Object.getPrototypeOf(value));
export function emptyPersonaDraft() {
  return {version: PERSONA_VERSION, displayName: "", description: "", caption: "", era: "unspecified", attire: "unspecified"};
}
export function normalizePersonaDraft(input = {}) {
  if (!plain(input)) throw new TypeError("Persona draft must be a plain object");
  for (const key of Reflect.ownKeys(input)) {
    if (!allowed.has(key)) throw new TypeError("Unknown persona field");
    const descriptor = Object.getOwnPropertyDescriptor(input, key);
    if (!descriptor || !Object.hasOwn(descriptor, "value")) throw new TypeError("Persona fields must be data values");
  }
  if (Object.hasOwn(input, "version") && input.version !== PERSONA_VERSION) throw new TypeError("Unsupported persona version");
  const draft = emptyPersonaDraft();
  for (const [key, max] of Object.entries(fields)) {
    if (!Object.hasOwn(input, key)) continue;
    if (typeof input[key] !== "string") throw new TypeError(key + " must be text");
    const text = input[key].normalize("NFC").trim();
    if (Array.from(text).length > max) throw new RangeError(key + " exceeds " + max + " characters");
    // eslint-disable-next-line no-control-regex -- reject control characters in the fictional persona input.
    if (/[\u0000-\u001f\u007f-\u009f]/u.test(text)) throw new TypeError(key + " contains control characters");
    draft[key] = text;
  }
  for (const [key, options] of [["era", ERA_OPTIONS], ["attire", ATTIRE_OPTIONS]]) {
    if (!Object.hasOwn(input, key)) continue;
    if (!options.includes(input[key])) throw new TypeError("Invalid " + key);
    draft[key] = input[key];
  }
  return draft;
}
export function hasPersonaContent(input) {
  const draft = normalizePersonaDraft(input);
  return Boolean(draft.displayName || draft.description || draft.caption ||
    draft.era !== "unspecified" || draft.attire !== "unspecified");
}
