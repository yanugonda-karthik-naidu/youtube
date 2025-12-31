import express from "express";

import { handlehistory, getallhistoryVideo } from "../controllers/history.js";

const routes = express.Router();

routes.post("/:videoId", handlehistory);

routes.get("/:userId", getallhistoryVideo);

export default routes;
