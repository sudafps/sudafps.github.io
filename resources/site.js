const fallback = document.querySelector("#spotify-fallback");
const spotifyPanel = document.querySelector("#spotify-controller");

window.onSpotifyIframeApiReady = (api) => {
  api.createController(document.querySelector("#spotify-mount"), {
    uri: "spotify:track:3WiUHWzBfHjpUxrvVQhax7",
    width: "100%",
    height: 152,
    theme: "dark",
  }, (controller) => {
    controller.addListener("ready", () => {
      fallback.hidden = true;
      spotifyPanel.hidden = false;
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

const status = document.querySelector(".status");
for (const button of document.querySelectorAll("[data-copy]")) {
  button.addEventListener("click", async () => {
    const username = button.dataset.copy;
    try {
      await navigator.clipboard.writeText(username);
      status.textContent = `Copied ${username}.`;
    } catch {
      status.textContent = `Username: ${username}. Select the text to copy it.`;
    }
  });
}
