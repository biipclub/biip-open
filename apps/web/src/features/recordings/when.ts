import type { Recording } from "@connect/shared";
import { day, time, weekdayOf } from "../../lib/format";

export const recordedAt = (r: Recording) => `${weekdayOf(r.startedAt)}, ${day(r.startedAt)} às ${time(r.startedAt)}`;
