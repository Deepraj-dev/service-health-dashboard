import source from "../data/service-usage.json" with { type: "json" };
import { prepareUsage } from "./usage.ts";

export const dataset = prepareUsage(source);
