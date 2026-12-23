// The page of the recovery desk. Everything on it is there without scripts, so that somebody who is
// worried reads at once. This opens the guide.

import("./voice.js").then(({ openVoice }) => openVoice()).catch(() => {
  document.getElementById("guide").textContent = "The guide could not be loaded. Everything on this page can be read without it.";
});
