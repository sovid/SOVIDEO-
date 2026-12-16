
const { addonBuilder, serveHTTP } = require("stremio-addon-sdk");
const express = require("express");

const manifest = require("./manifest.json");
const builder = new addonBuilder(manifest);

const catalogs = {
  "sovideo-voyo": {
    name: "VOYO",
    type: "movie",
    description: "Acces la platforma oficiala VOYO",
    poster: "https://voyo.protv.ro/"
  },
  "sovideo-filme": {
    name: "Filme SOVIDEO",
    type: "movie"
  },
  "sovideo-tv": {
    name: "TV LIVE SOVIDEO",
    type: "tv"
  }
};

builder.defineCatalogHandler(async ({ type, id }) => {
  if (id === "sovideo-voyo") {
    return {
      metas: [{
        id: "sovideo_voyo",
        type: "movie",
        name: "Deschide VOYO",
        poster: "https://voyo.protv.ro/favicon.ico",
        description: "Acceseaza platforma oficiala VOYO"
      }]
    };
  }

  return { metas: [] };
});

builder.defineMetaHandler(async ({ type, id }) => {
  if (id === "sovideo_voyo") {
    return {
      meta: {
        id: "sovideo_voyo",
        type: "movie",
        name: "VOYO",
        description: "Deschide platforma oficiala VOYO",
        poster: "https://voyo.protv.ro/favicon.ico"
      }
    };
  }

  return { meta: null };
});

builder.defineStreamHandler(async ({ type, id }) => {
  if (id === "sovideo_voyo") {
    return {
      streams: [{
        title: "Vizionare pe platforma oficiala VOYO",
        externalUrl: "https://voyo.protv.ro/"
      }]
    };
  }

  return { streams: [] };
});

const app = express();

serveHTTP(builder.getInterface(), {
  port: process.env.PORT || 7000,
  app
});
