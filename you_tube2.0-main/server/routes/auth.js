import express from "express";
import { getallusers, login, updateprofile } from "../controllers/auth.js";
const routes = express.Router();

routes.post("/login", login);
routes.get("/get", getallusers);
routes.patch("/update/:id", updateprofile);
export default routes;
