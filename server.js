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
    return { metas: [] };
  }

  return { metas: [] };
});

// Informatii despre continut
builder.defineMetaHandler(async ({ type, id }) => {
  return { meta: null };
});

// Surse de redare
builder.defineStreamHandler(async ({ type, id }) => {
  return { streams: [] };
});

const app = express();

serveHTTP(builder.getInterface(), {
  port: process.env.PORT || 7000,
  app
});
