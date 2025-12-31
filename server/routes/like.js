import express from "express";

import { handlelike, handledislike, getLikeStatus, getallLikedVideo } from "../controllers/like.js";

const routes = express.Router();

routes.post("/:videoId", handlelike);
routes.post("/dislike/:videoId", handledislike);

routes.get("/status/:videoId/:userId", getLikeStatus);

routes.get("/:userId", getallLikedVideo);

export default routes;
