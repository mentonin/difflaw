#!/usr/bin/env node
import { runBackendCli } from './composition.js';

process.exitCode = runBackendCli(process.argv);
