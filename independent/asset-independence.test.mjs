import test from "node:test";
import assert from "node:assert/strict";
import {readFile, mkdtemp, writeFile, rm} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {GAMES as localGames} from "../independent-web/local-games.mjs";
import {GAMES as legacyGames} from "../src/lib/games.js";
import {openAuth} from "./auth.mjs";
import {openStore} from "./store.mjs";
import {createLocalApi} from "./http.mjs";

test("independent room catalog preserves metadata and has only local artwork paths", () => {
  assert.equal(localGames.length, legacyGames.length);
  for (const [index, game] of localGames.entries()) {
    const {image, ...metadata} = game;
    const {image: legacyImage, ...legacyMetadata} = legacyGames[index];
    assert.deepEqual(metadata, legacyMetadata);
    assert.equal(image, "/assets/aurum-" + game.id + ".png");
    assert.match(legacyImage, /^https:\/\/media\.base44\.com\//);
  }
});

test("independent theme and floor reference only local sources", async () => {
  const read = path => readFile(new URL("../independent-web/" + path, import.meta.url), "utf8");
  const [theme, main, floor, catalog] = await Promise.all(["theme.css","main.jsx","Floor.jsx","local-games.mjs"].map(read));
  assert.doesNotMatch(theme, /@import|https?:\/\//i);
  assert.match(main, /import "\.\/theme\.css"/);
  assert.doesNotMatch(main, /@\/index\.css/);
  assert.match(floor, /from "\.\/local-games\.mjs"/);
  assert.match(floor, /src=\{game\.image\}/);
  assert.doesNotMatch(catalog, /https?:\/\//);
});

test("static browser response confines fonts, styles, images and network to local policy", async t => {
  const root = await mkdtemp(join(tmpdir(),"aurum-static-"));
  const auth=openAuth(),store=openStore();
  await writeFile(join(root,"index.html"), '<div id="root"></div>');
  const server=createLocalApi({auth,store,staticRoot:root});
  t.after(async()=>{if(server.listening)await new Promise(resolve=>server.close(resolve));auth.close();store.close();await rm(root,{recursive:true,force:true});});
  await new Promise((resolve,reject)=>{server.once("error",reject);server.listen(0,"127.0.0.1",resolve);});
  const response=await fetch("http://127.0.0.1:"+server.address().port+"/");
  assert.equal(response.status,200);
  const directives=Object.fromEntries(response.headers.get("content-security-policy").split(";").map(s=>{const [key,...values]=s.trim().split(/\s+/);return [key,values]}));
  assert.deepEqual(directives["font-src"],["'self'"]);
  assert.deepEqual(directives["style-src"],["'self'","'unsafe-inline'"]);
  assert.deepEqual(directives["img-src"],["'self'","data:"]);
  assert.deepEqual(directives["connect-src"],["'self'"]);
});

