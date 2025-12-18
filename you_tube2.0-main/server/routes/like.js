  import express from "express";
import { handlelike, getallLikedVideo, deletelike, handleDislike } from "../controllers/like.js";

const routes = express.Router();
routes.get("/:userId", getallLikedVideo);
routes.post("/:videoId", handlelike);
routes.post("/dislike/:videoId", handleDislike);
routes.delete("/:id", deletelike);
export default routes;
