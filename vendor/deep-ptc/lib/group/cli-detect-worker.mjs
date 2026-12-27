// Worker thread entry for detectClisAsync (cli-detect-async.mjs): runs one detection and posts it back.
import { parentPort, workerData } from 'node:worker_threads';
import { runDetection } from './cli-detect-async.mjs';

parentPort?.postMessage(runDetection(workerData?.customPaths));
