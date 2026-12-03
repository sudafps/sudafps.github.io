const fallback = document.querySelector("#spotify-fallback");
const spotifyPanel = document.querySelector("#spotify-controller");

window.onSpotifyIframeApiReady = (api) => {
  api.createController(document.querySelector("#spotify-mount"), {
    uri: "spotify:track:3WiUHWzBfHjpUxrvVQhax7",
    width: "100%",
    height: 152,
    theme: "dark",
  }, (controller) => {
    const firstInteraction = new AbortController();

    function stopRetrying() {
      firstInteraction.abort();
    }

    controller.addListener("playback_started", stopRetrying);
    controller.addListener("playback_update", ({ data }) => {
      if (data && !data.isPaused && data.position > 0) stopRetrying();
    });

    controller.addListener("ready", () => {
      fallback.hidden = true;
      spotifyPanel.hidden = false;
      const retryPlayback = () => {
        stopRetrying();
        controller.play();
      };
      const options = { signal: firstInteraction.signal };
      window.addEventListener("click", retryPlayback, options);
      window.addEventListener("keydown", retryPlayback, options);
      controller.play();
    });
  });
};

const spotifyScript = document.createElement("script");
spotifyScript.src = "https://open.spotify.com/embed/iframe-api/v1";
document.head.append(spotifyScript);

const discord = document.querySelector(".discord-panel");
const discordId = discord.dataset.discordId;
const presenceLabel = document.querySelector("#presence-label");
const discordActivity = document.querySelector("#discord-activity");
const presenceLabels = new Map([
  ["online", "Online"],
  ["idle", "Idle"],
  ["dnd", "Do not disturb"],
  ["offline", "Offline"],
]);

async function refreshDiscordStatus() {
  try {
    const response = await fetch(`https://api.lanyard.rest/v1/users/${discordId}`, {
      signal: AbortSignal.timeout(8000),
    });
    const { success, data } = await response.json();
    if (!response.ok || !success || !presenceLabels.has(data?.discord_status)) {
      throw new Error("Discord presence unavailable");
    }

    discord.dataset.presence = data.discord_status;
    presenceLabel.textContent = presenceLabels.get(data.discord_status);
    const customStatus = data.activities?.find((activity) => activity.type === 4);
    discordActivity.textContent = customStatus?.state ?? "";
    discordActivity.hidden = !discordActivity.textContent;
  } catch {
    delete discord.dataset.presence;
    presenceLabel.textContent = "Status unavailable";
    discordActivity.hidden = true;
  }
}

if (/^\d{17,20}$/.test(discordId)) {
  refreshDiscordStatus();
  setInterval(refreshDiscordStatus, 30000);
}

for (const button of document.querySelectorAll("[data-copy]")) {
  button.addEventListener("click", async () => {
    const value = button.dataset.copy;
    const status = button.closest("[data-copy-card]").querySelector(".status");
    try {
      await navigator.clipboard.writeText(value);
      status.textContent = `Copied ${value}.`;
    } catch {
      status.textContent = `Copy manually: ${value}`;
    }
  });
}

const serverAddress = document.querySelector(".server-address").textContent.trim();
const serverStatus = document.querySelector("#server-status");

async function refreshServerStatus() {
  let state = "unknown";
  let label = "Status unavailable";
  try {
    const response = await fetch(
      `https://api.mcsrvstat.us/3/${encodeURIComponent(serverAddress)}`,
      { signal: AbortSignal.timeout(8000) },
    );
    if (!response.ok) throw new Error("Server status request failed");
    const { online } = await response.json();
    if (typeof online === "boolean") {
      state = online ? "online" : "offline";
      label = online ? "Online" : "Offline";
    }
  } catch {
    // Leave the status unknown if the check fails.
  }

  serverStatus.parentElement.dataset.serverState = state;
  if (serverStatus.textContent !== label) serverStatus.textContent = label;
}

refreshServerStatus();
setInterval(refreshServerStatus, 300000);
