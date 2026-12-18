
const { addonBuilder, serveHTTP } = require("stremio-addon-sdk");
const express = require("express");
const manifest = require("./manifest.json");
const builder = new addonBuilder(manifest);
const YOUTUBE_API_KEY = process.env.YOUTUBE_API_KEY;
const YOUTUBE_HANDLE = "@FILMUL_TAU";
const ARTE_YOUTUBE_HANDLE = "@artetvdocumentare";
let youtubeVideosCache = [];
let youtubeCacheTime = 0;
let arteVideosCache = [];
let arteCacheTime = 0;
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

async function getYouTubeVideos() {
  if (
    Date.now() - youtubeCacheTime < 30 * 60 * 1000 &&
    youtubeVideosCache.length > 0
  ) {
    return youtubeVideosCache;
  }

  if (!YOUTUBE_API_KEY) {
    throw new Error("Lipsește YOUTUBE_API_KEY");
  }

  const base = "https://www.googleapis.com/youtube/v3/";

  const channelResponse = await fetch(
    base + "channels?part=contentDetails&forHandle=" +
    encodeURIComponent(YOUTUBE_HANDLE) +
    "&key=" + YOUTUBE_API_KEY
  );

  const channelData = await channelResponse.json();

  if (!channelResponse.ok || !channelData.items?.length) {
    throw new Error("Canalul YouTube nu a fost găsit");
  }

  const uploadsId =
    channelData.items[0].contentDetails.relatedPlaylists.uploads;

  let pageToken = "";
  const videos = [];

  do {
    const url = new URL(base + "playlistItems");
    url.searchParams.set("part", "snippet");
    url.searchParams.set("playlistId", uploadsId);
    url.searchParams.set("maxResults", "50");
    url.searchParams.set("key", YOUTUBE_API_KEY);

    if (pageToken) {
      url.searchParams.set("pageToken", pageToken);
    }

    const response = await fetch(url);
    const data = await response.json();

    if (!response.ok) {
      throw new Error("Eroare YouTube API");
    }

    for (const item of data.items || []) {
      const video = item.snippet;
      const videoId = video.resourceId?.videoId;

      if (!videoId) continue;

      videos.push({
        id: "sovideo_yt_" + videoId,
        type: "movie",
        name: video.title,
        poster:
          video.thumbnails?.high?.url ||
          video.thumbnails?.medium?.url ||
          video.thumbnails?.default?.url,
        posterShape: "landscape",
        description: video.description || "",
        releaseInfo: video.publishedAt?.slice(0, 10)
      });
    }

    pageToken = data.nextPageToken || "";

  } while (pageToken);

  youtubeVideosCache = videos;
  youtubeCacheTime = Date.now();

  return videos;
}
async function getArteYouTubeVideos() {
  if (
    Date.now() - arteCacheTime < 30 * 60 * 1000 &&
    arteVideosCache.length > 0
  ) {
    return arteVideosCache;
  }

  if (!YOUTUBE_API_KEY) {
    throw new Error("Lipsește YOUTUBE_API_KEY");
  }

  const base = "https://www.googleapis.com/youtube/v3/";

  const channelResponse = await fetch(
    base + "channels?part=contentDetails&forHandle=" +
    encodeURIComponent(ARTE_YOUTUBE_HANDLE) +
    "&key=" + YOUTUBE_API_KEY
  );

  const channelData = await channelResponse.json();

  if (!channelResponse.ok || !channelData.items?.length) {
    throw new Error("Canalul ARTE nu a fost găsit");
  }

  const uploadsId =
    channelData.items[0].contentDetails.relatedPlaylists.uploads;

  let pageToken = "";
  const videos = [];

  do {
    const url = new URL(base + "playlistItems");
    url.searchParams.set("part", "snippet");
    url.searchParams.set("playlistId", uploadsId);
    url.searchParams.set("maxResults", "50");
    url.searchParams.set("key", YOUTUBE_API_KEY);

    if (pageToken) {
      url.searchParams.set("pageToken", pageToken);
    }

    const response = await fetch(url);
    const data = await response.json();

    if (!response.ok) {
      throw new Error("Eroare YouTube API ARTE");
    }

    for (const item of data.items || []) {
      const video = item.snippet;
      const videoId = video.resourceId?.videoId;

      if (!videoId) continue;

      videos.push({
        id: "sovideo_arte_yt_" + videoId,
        type: "movie",
        name: video.title,
        poster:
          video.thumbnails?.high?.url ||
          video.thumbnails?.medium?.url ||
          video.thumbnails?.default?.url,
        posterShape: "landscape",
        description: video.description || "",
        releaseInfo: video.publishedAt?.slice(0, 10)
      });
    }

    pageToken = data.nextPageToken || "";

  } while (pageToken);

  arteVideosCache = videos;
  arteCacheTime = Date.now();

  return videos;
}
// Catalog TV
builder.defineCatalogHandler(async ({ type, id }) => {
    if (type === "movie" && id === "sovideo-filme") {
    try {
      const videos = await getYouTubeVideos();
      return { metas: videos };
    } catch (error) {
      console.error("YouTube catalog:", error.message);
      return { metas: [] };
    }
  }
if (type === "movie" && id === "sovideo-documentare") {
  const manualArteVideos = [
    {
      id: "sovideo_arte_120877_006_A",
      type: "movie",
      name: "Salvatorii locurilor uitate din România",
      description: "Documentar ARTE despre patrimoniul cultural abandonat al României. Audio în română.",
      posterShape: "landscape"
    },
    {
      id: "sovideo_arte_120880_012_A",
      type: "movie",
      name: "Diaspora română: dorul de casă sau de ducă?",
      description: "Documentar ARTE despre românii plecați la muncă în străinătate. Audio în română.",
      posterShape: "landscape"
    }
  ];

  try {
    const arteVideos = await getArteYouTubeVideos();
    return { metas: [...manualArteVideos, ...arteVideos] };
  } catch (error) {
    console.error("ARTE catalog:", error.message);
    return { metas: manualArteVideos };
  }
}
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
    if (type === "movie" && id.startsWith("sovideo_yt_")) {
    try {
      const videos = await getYouTubeVideos();
      const video = videos.find(item => item.id === id);

      if (video) {
        return { meta: video };
      }
    } catch (error) {
      console.error("YouTube meta:", error.message);
    }

    return { meta: null };
  }
  if (type === "movie" && id.startsWith("sovideo_arte_yt_")) {
  try {
    const videos = await getArteYouTubeVideos();
    const video = videos.find(item => item.id === id);

    if (video) {
      return { meta: video };
    }
  } catch (error) {
    console.error("ARTE YouTube meta:", error.message);
  }

  return { meta: null };
}
  if (type === "movie" && id === "sovideo_arte_120877_006_A") {
  return {
    meta: {
      id: id,
      type: "movie",
      name: "Salvatorii locurilor uitate din România",
      description: "Documentar ARTE. Audio în română.",
      posterShape: "landscape"
    }
  };
}

if (type === "movie" && id === "sovideo_arte_120880_012_A") {
  return {
    meta: {
      id: id,
      type: "movie",
      name: "Diaspora română: dorul de casă sau de ducă?",
      description: "Documentar ARTE. Audio în română.",
      posterShape: "landscape"
    }
  };
}
  if (type === "movie" && id === "sovideo_arte_120877_006_A") {
  return {
    streams: [{
      title: "Deschide pe ARTE.tv",
      externalUrl: "https://www.arte.tv/ro/videos/120877-006-A/arte-regards/"
    }]
  };
}

if (type === "movie" && id === "sovideo_arte_120880_012_A") {
  return {
    streams: [{
      title: "Deschide pe ARTE.tv",
      externalUrl: "https://www.arte.tv/ro/videos/120880-012-A/arte-regards/"
    }]
  };
}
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
     if (type === "movie" && id.startsWith("sovideo_yt_")) {
    const videoId = id.replace("sovideo_yt_", "");

    return {
      streams: [
        {
          title: "Player integrat Stremio",
          ytId: videoId
        },
        {
          title: "Player extern YouTube",
          externalUrl: "https://www.youtube.com/watch?v=" + videoId
        }
      ]
    };
  }
  if (type === "movie" && id.startsWith("sovideo_arte_yt_")) {
  const videoId = id.replace("sovideo_arte_yt_", "");

  return {
    streams: [
      {
        title: "Player integrat Stremio",
        ytId: videoId
      },
      {
        title: "Player extern YouTube",
        externalUrl: "https://www.youtube.com/watch?v=" + videoId
      }
    ]
  };
}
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
