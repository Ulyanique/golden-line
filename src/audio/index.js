import BankWorker from './bank-worker.js?worker&inline';
import { buildBank } from './bank.js';
import { createEngine } from './engine.js';
import { createAudio } from './create-audio.js';

export function create(ctx) {
  return createAudio(ctx, { BankWorkerClass: BankWorker, buildBankFn: buildBank, createEngineFn: createEngine });
}
