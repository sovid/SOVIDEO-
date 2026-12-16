const { addonBuilder, serveHTTP } = require("stremio-addon-sdk");
const express = require("express");

const manifest = require("./manifest.json");
const builder = new addonBuilder(manifest);

// Catalog filme
builder.defineCatalogHandler(async ({ type, id }) => {
  if (id === "sovideo-filme" && type === "movie") {
    return { metas: [] };
  }

  if (id === "sovideo-documentare" && type === "movie") {
    return { metas: [] };
  }

  if (id === "sovideo-tv" && type === "tv") {
    return {
      metas: [
        {
          id: "sovideo_tv_1",
          type: "tv",
          name: "SOVIDEO TV HBO 1",
          poster: "https://placehold.co/300x450?text=HBO+1",
          description: "SOVIDEO TV HBO 1 - LIVE"
        },
        {
          id: "sovideo_tv_2",
          type: "tv",
          name: "SOVIDEO TV HBO 2",
          poster: "https://placehold.co/300x450?text=HBO+2",
          description: "SOVIDEO TV HBO 2 - LIVE"
        }
      ]
    };
}
        {
          id: "sovideo_tv_1",
          type: "tv",
          name: "SOVIDEO TV LIVE 1",
          poster: "https://placehold.co/300x450?text=SOVIDEO+TV",
          description: "Transmisie TV live"
        }
      ]
    };
}

if (id === "sovideo_tv_2" && type === "tv") {
  return {
    meta: {
      id: "sovideo_tv_2",
      type: "tv",
      name: "SOVIDEO TV HBO 2",
      poster: "https://placehold.co/300x450?text=HBO+2",
      description: "SOVIDEO TV HBO 2 - LIVE"
    }
  };
}
  return { metas: [] };
});

// Informatii despre continut
builder.defineMetaHandler(async ({ type, id }) => {
  if (id === "sovideo_tv_1" && type === "tv") {
    return {
      meta: {
        id: "sovideo_tv_1",
        type: "tv",
        name: "SOVIDEO TV LIVE 1",
        poster: "https://placehold.co/300x450?text=SOVIDEO+TV",
        description: "Transmisie TV live"
      }
    };
  }

  return { meta: null };
});

// Surse de redare
builder.defineStreamHandler(async ({ type, id }) => {
  if (id === "sovideo_tv_1" && type === "tv") {
    return {
      streams: [
        {
          title: "SOVIDEO TV LIVE 1",
          url: "https://rundle.tv/proxy5.php?src=https://thor1.syndula001.cfd/h1/usergendx172s9rnd.m3u8"
        }
      ]
    };
  }
if (id === "sovideo_tv_2" && type === "tv") {
  return {
    streams: [
      {
        title: "SOVIDEO TV HBO 2",
        url: "https://rundle.tv/proxy5.php?src=https://onyx1.mofta001.cfd/h2/usergendxn430rnd.m3u8"
      }
    ]
  };
}
  
  return { streams: [] };
});

const app = express();

serveHTTP(builder.getInterface(), {
  port: process.env.PORT || 7000,
  app
});
