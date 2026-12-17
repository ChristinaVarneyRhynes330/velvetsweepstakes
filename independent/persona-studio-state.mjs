import {emptyPersonaDraft, normalizePersonaDraft, hasPersonaContent} from './persona-draft.mjs';

export const PERSONA_FIELDS = Object.freeze(['displayName','description','era','attire','caption']);
export const PERSONA_LIMITS = Object.freeze({displayName:80,description:400,caption:160});
export function inspectPersonaInput(input) {
  const draft = emptyPersonaDraft();
  const errors = {};
  for (const field of PERSONA_FIELDS) {
    try { draft[field] = normalizePersonaDraft({[field]:input[field]})[field]; }
    catch {
      errors[field] = PERSONA_LIMITS[field]
        ? `Use plain text, up to ${PERSONA_LIMITS[field]} characters, without line breaks or control characters.`
        : 'Choose an available option.';
    }
  }
  const valid = Object.keys(errors).length === 0;
  return {draft, errors, valid, hasContent:valid && hasPersonaContent(draft)};
}
