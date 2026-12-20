// MOCK-001: bun outbox:tail <channel> prints new lines as they arrive.
import { closeSync, fstatSync, openSync, readSync, existsSync } from 'node:fs';
import { CHANNELS, currentFile, type OutboxChannel } from '../src/outbox';

const channel = process.argv[2] as OutboxChannel;
if (!CHANNELS.includes(channel)) {
  console.error(`Usage: bun outbox:tail <${CHANNELS.join('|')}>`);
  process.exit(1);
}

const file = currentFile(channel);
let inode = 0;
let offset = 0;

function poll(print: boolean) {
  if (!existsSync(file)) return;
  const handle = openSync(file, 'r');
  try {
    const stat = fstatSync(handle);
    // A rotated or cleared file starts again from the top.
    if (stat.ino !== inode || stat.size < offset) offset = 0;
    inode = stat.ino;
    const chunk = Buffer.alloc(stat.size - offset);
    readSync(handle, chunk, 0, chunk.length, offset);
    // Only whole lines: the rest is read next time.
    const end = chunk.lastIndexOf('\n') + 1;
    if (print) process.stdout.write(chunk.subarray(0, end));
    offset += end;
  } finally {
    closeSync(handle);
  }
}

poll(false);
console.error(`Watching ${file} (Ctrl+C to stop)`);
setInterval(() => poll(true), 500);
