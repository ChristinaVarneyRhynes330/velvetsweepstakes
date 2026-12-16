import { mkdirSync } from "node:fs";
import { openStore } from "./store.mjs";
import {acquireLocalLock} from "./maintenance-lock.mjs";
mkdirSync(".independent-data",{recursive:true});
acquireLocalLock(".independent-data");
const store=openStore(".independent-data/aurum-local.sqlite");
try {
  // An unapproved synthetic local test account, not a real user.
  const player=store.createPlayer("local-development-fixture");
  console.log("Aurum House independent development store (simulated coins only)");
  console.log({ ...player, reconciled:store.reconcile(player.id), gameplay:"not connected; no purchases or prizes" });
} finally { store.close(); }
