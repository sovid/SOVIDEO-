
const { addonBuilder, serveHTTP } = require("stremio-addon-sdk");
const express = require("express");

const manifest = require("./manifest.json");

const builder = new addonBuilder(manifest);

// Catalogul de filme
builder.defineCatalogHandler(async ({ type, id }) => {
  if (type !== "movie" || id !== "sovideo-filme") {
    return { metas: [] };
  }

  return { metas: [] };
});

// Informații despre filme și televiziuni
builder.defineMetaHandler(async ({ type, id }) => {
  return { meta: null };
});

// Surse video
builder.defineStreamHandler(async ({ type, id }) => {
  return { streams: [] };
});

const app = express();

serveHTTP(builder.getInterface(), {
  port: process.env.PORT || 7000,
  app
});
