import { Router, type IRouter } from "express";
import { GetBankCustomersResponse } from "@workspace/api-zod";
import snapshot from "../../data/bank.json";

const router: IRouter = Router();
// Parse once at startup. Fail explicitly instead of serving malformed analytics.
const dataset = GetBankCustomersResponse.parse(snapshot);

router.get("/bank/customers", (_req, res): void => {
  res.setHeader("Cache-Control", "private, max-age=300");
  res.json(dataset);
});

export default router;
