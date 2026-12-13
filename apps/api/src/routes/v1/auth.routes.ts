import { Router } from "express";
import { asyncHandler } from "../../utils/asyncHandler.js";
import { login, me, register } from "../../controllers/auth.controller.js";
import { authenticate } from "../../middlewares/auth.middleware.js";

const router = Router();

router.post("/register", asyncHandler(register));

router.post("/login", asyncHandler(login));

router.get("/me", authenticate, asyncHandler(me));
router.post("/me", authenticate, asyncHandler(me));

export default router;
