// Pure policy shared by the transitional backend and independent local tests.
export function playBlockReason({ approved, controls, now = Date.now() }) {
  if (approved !== true) return "adult_approval_required";
  if (!controls || !controls.id) return "controls_unavailable";
  for (const field of ["self_excluded_until", "break_until"]) {
    const value = controls[field];
    if (value == null || value === "") continue;
    const until = Date.parse(value);
    if (!Number.isFinite(until)) return "controls_unavailable";
    if (until > now) return field === "self_excluded_until" ? "self_excluded" : "on_break";
  }
  return null;
}
