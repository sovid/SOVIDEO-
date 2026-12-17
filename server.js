
const { addonBuilder, serveHTTP } = require("stremio-addon-sdk");
const express = require("express");
const tls = require("tls");
const manifest = require("./manifest.json");
const builder = new addonBuilder(manifest);

function checkSSL(streamUrl) {
  return new Promise((resolve) => {
    try {
      const parsed = new URL(streamUrl);

      if (parsed.protocol !== "https:") {
        console.log("[SSL] Flux fără HTTPS:", parsed.hostname);
        return resolve();
      }

      const socket = tls.connect({
        host: parsed.hostname,
        port: 443,
        servername: parsed.hostname,
        rejectUnauthorized: true,
        timeout: 5000
      });

      socket.on("secureConnect", () => {
        console.log("[SSL OK]", parsed.hostname);
        socket.end();
        resolve();
      });

      socket.on("error", (error) => {
        console.log(
          "[SSL ERROR]",
          parsed.hostname,
          error.code,
          error.message
        );
        resolve();
      });

      socket.on("timeout", () => {
        console.log("[SSL TIMEOUT]", parsed.hostname);
        socket.destroy();
        resolve();
      });

    } catch (error) {
      console.log("[SSL CHECK ERROR]", error.message);
      resolve();
    }
  });
}


const PLAYLIST_URL =
  "https://iptv-org.github.io/iptv/languages/ron.m3u";

let channelsCache = [];
let cacheTime = 0;

const hboChannels = [
  {
    id: "sovideo_tv_1",
    type: "tv",
    name: "SOVIDEO TV HBO 1",
    poster: "https://placehold.co/800x450?text=HBO+1",
posterShape: "landscape",
    description: "SOVIDEO TV HBO 1 - LIVE"
  },
  {
    id: "sovideo_tv_2",
    type: "tv",
    name: "SOVIDEO TV HBO 2",
    poster: "https://placehold.co/800x450?text=HBO+2",
posterShape: "landscape",
    description: "SOVIDEO TV HBO 2 - LIVE"
  }
];

async function getChannels() {
  if (Date.now() - cacheTime < 10 * 60 * 1000 &&
      channelsCache.length > 0) {
    return channelsCache;
  }

  const response = await fetch(PLAYLIST_URL);

  if (!response.ok) {
    throw new Error("Nu se poate încărca playlistul IPTV");
  }

  const content = await response.text();
  const lines = content.split(/\r?\n/);

  const channels = [];
  let info = null;

  for (const line of lines) {
    const value = line.trim();

    if (value.startsWith("#EXTINF:")) {
      const comma = value.lastIndexOf(",");
      if (comma === -1) continue;

      const attributes = value.substring(0, comma);
      const name = value.substring(comma + 1).trim();

      const logoMatch = attributes.match(/tvg-logo="([^"]*)"/);
      const logo = logoMatch ? logoMatch[1] : "";

      info = { name, logo };

    } else if (value.startsWith("http") && info) {
      channels.push({
        id: "sovideo_ron_" + channels.length,
        type: "tv",
        name: info.name,
        poster: info.logo || "https://placehold.co/800x450?text=TV",
posterShape: "landscape",
        description: info.name + " - SOVIDEO TV LIVE",
        streamUrl: value
      });

      info = null;
    }
  }

  channelsCache = channels;
  cacheTime = Date.now();

  return channels;
}

// Catalog TV
builder.defineCatalogHandler(async ({ type, id }) => {
  if (type === "tv" && id === "sovideo-tv") {
    let channels = [];

    try {
      channels = await getChannels();
    } catch (error) {
      console.error("IPTV catalog:", error.message);
    }

    return {
      metas: [
        ...hboChannels,
        ...channels.map(({ streamUrl, ...meta }) => meta)
      ]
    };
  }

  return { metas: [] };
});

// Informatii canale
builder.defineMetaHandler(async ({ type, id }) => {
  if (type !== "tv") {
    return { meta: null };
  }

  const hbo = hboChannels.find(channel => channel.id === id);

  if (hbo) {
    return { meta: hbo };
  }

  if (id.startsWith("sovideo_ron_")) {
    try {
      const channels = await getChannels();
      const channel = channels.find(item => item.id === id);

      if (channel) {
        const { streamUrl, ...meta } = channel;
        return { meta };
      }
    } catch (error) {
      console.error("IPTV meta:", error.message);
    }
  }

  return { meta: null };
});

// Surse de redare
builder.defineStreamHandler(async ({ type, id }) => {
  if (type !== "tv") {
    return { streams: [] };
  }

  if (id === "sovideo_tv_1") {
    return {
      streams: [{
        title: "SOVIDEO TV HBO 1",
        url: "https://rundle.tv/proxy5.php?src=https://thor1.syndula001.cfd/h1/usergendx172s9rnd.m3u8"
      }]
    };
  }

  if (id === "sovideo_tv_2") {
    return {
      streams: [{
        title: "SOVIDEO TV HBO 2",
        url: "https://rundle.tv/proxy5.php?src=https://onyx1.mofta001.cfd/h2/usergendxn430rnd.m3u8"
      }]
    };
  }

  if (id.startsWith("sovideo_ron_")) {
    try {
      const channels = await getChannels();
      const channel = channels.find(item => item.id === id);

     if (channel) {
  checkSSL(channel.streamUrl);

  return {
    streams: [{
      title: channel.name,
      url: channel.streamUrl
    }]
  };
}
    } catch (error) {
      console.error("IPTV stream:", error.message);
    }
  }

  return { streams: [] };
});

const app = express();

serveHTTP(builder.getInterface(), {
  port: process.env.PORT || 7000,
  app
});
