import { eveChannel } from "eve/channels/eve";
import { localDev } from "eve/channels/auth";
import { createEveGateAuth } from "../lib/clerk-gate";

const allowLocalDev = process.env.EVE_ALLOW_LOCAL_DEV === "true";

export default eveChannel({
  auth: allowLocalDev
    ? [createEveGateAuth(), localDev()]
    : [createEveGateAuth()],
  uploadPolicy: "disabled",
});
