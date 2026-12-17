import {test} from "node:test";
import assert from "node:assert/strict";
import {emptyPersonaDraft, normalizePersonaDraft, hasPersonaContent, ERA_OPTIONS, ATTIRE_OPTIONS} from "./persona-draft.mjs";
test("optional persona begins empty and is independently resettable", () => {
  assert.deepEqual(normalizePersonaDraft(), emptyPersonaDraft());
  assert.equal(hasPersonaContent({}), false);
  const first = emptyPersonaDraft(); first.displayName = "Test";
  assert.equal(emptyPersonaDraft().displayName, "");
});
test("normalizes fictional text and accepts choices without requiring a name", () => {
  assert.equal(normalizePersonaDraft({displayName:"  Fictional Name  "}).displayName, "Fictional Name");
  assert.equal(normalizePersonaDraft({displayName:"e\u0301"}).displayName, "é");
  assert.equal(hasPersonaContent({era:"mixed"}), true);
  for (const era of ERA_OPTIONS) assert.equal(normalizePersonaDraft({era}).era, era);
  for (const attire of ATTIRE_OPTIONS) assert.equal(normalizePersonaDraft({attire}).attire, attire);
});
test("rejects excessive text, control characters, non-text and invalid selections", () => {
  assert.throws(() => normalizePersonaDraft({displayName:"x".repeat(81)}), RangeError);
  assert.throws(() => normalizePersonaDraft({description:"x".repeat(401)}), RangeError);
  assert.throws(() => normalizePersonaDraft({caption:"x".repeat(161)}), RangeError);
  assert.throws(() => normalizePersonaDraft({displayName:"a\u0000b"}), TypeError);
  assert.throws(() => normalizePersonaDraft({displayName:3}), TypeError);
  assert.throws(() => normalizePersonaDraft({era:"invalid"}), TypeError);
  assert.throws(() => normalizePersonaDraft({version:2}), TypeError);
});
test("does not accept financial, authority, account or arbitrary data", () => {
  for (const key of ["balance","role","adultApproved","ownerId","userId","odds","reward","wallet","html","__proto__","constructor"]) {
    const input = Object.create(null); input[key] = "test";
    assert.throws(() => normalizePersonaDraft(input), TypeError);
  }
});
test("rejects non-plain input, symbols and getters without executing them", () => {
  for (const input of [null, [], new Date(), 42, "name", {[Symbol()]:1}]) {
    assert.throws(() => normalizePersonaDraft(input), TypeError);
  }
  let read = false;
  assert.throws(() => normalizePersonaDraft({get displayName(){read=true;return "name"}}), TypeError);
  assert.equal(read, false);
});
test("plain text output is not presentation markup and no content is generated", () => {
  const draft = normalizePersonaDraft({caption:"<b>fiction</b>"});
  assert.equal(draft.caption, "<b>fiction</b>");
  // UI must render this as plain text, never HTML.
  assert.deepEqual(Object.keys(draft), Object.keys(emptyPersonaDraft()));
});
