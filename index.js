import { apply, isSupported } from "./document-promises.js";
if (typeof Document !== "undefined" && !isSupported()) apply();
