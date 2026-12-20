// MOCK-003: bun outbox:clear empties the mock outbox.
import { outboxDir, resetOutbox } from '../src/outbox';

resetOutbox();
console.log(`Cleared ${outboxDir()}`);
