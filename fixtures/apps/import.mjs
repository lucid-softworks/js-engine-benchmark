import { parentPort, workerData } from "node:worker_threads";
import { addDays, getDate } from "date-fns";
parentPort.postMessage(getDate(addDays(new Date(2024, 0, 1), workerData)));
