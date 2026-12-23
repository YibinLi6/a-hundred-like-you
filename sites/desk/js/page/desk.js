// The page of one hospital's desk. Its words are in the page already. This draws the people, shows
// where to tell us about a mistake, and opens the guide.

import "./lines.js";
import "./tell.js";

import("./voice.js").then(({ openVoice }) => openVoice()).catch(() => {
  document.getElementById("guide").textContent = "The guide could not be loaded. Everything on this page can be read without it.";
});
