import test from 'node:test';
import assert from 'node:assert/strict';
import {emptyPersonaDraft} from './persona-draft.mjs';
import {inspectPersonaInput} from './persona-studio-state.mjs';

test('empty and partial studio forms remain optional',()=>{
  assert.deepEqual(inspectPersonaInput(emptyPersonaDraft()),{draft:emptyPersonaDraft(),errors:{},valid:true,hasContent:false});
  const result=inspectPersonaInput({...emptyPersonaDraft(),era:'mixed'});
  assert.equal(result.valid,true);assert.equal(result.hasContent,true);assert.equal(result.draft.displayName,'');
});
test('invalid fields are isolated, not included in the preview',()=>{
  const result=inspectPersonaInput({...emptyPersonaDraft(),displayName:'x'.repeat(81),description:'Line\nbreak',era:'invalid',caption:' <b>fiction</b> '});
  assert.equal(result.valid,false);assert.equal(result.hasContent,false);assert.deepEqual(Object.keys(result.errors),['displayName','description','era']);
  assert.equal(result.draft.displayName,'');assert.equal(result.draft.caption,'<b>fiction</b>');assert.equal(result.draft.era,'unspecified');
});
test('studio normalization never propagates arbitrary fields',()=>{
  const result=inspectPersonaInput({...emptyPersonaDraft(),displayName:'  Élan  ',role:'operator',balance:100,accountId:'test'});
  assert.equal(result.valid,true);assert.equal(result.draft.displayName,'Élan');assert.equal(Object.keys(result.draft).length,6);
  assert.equal('role' in result.draft,false);assert.equal('balance' in result.draft,false);
});
