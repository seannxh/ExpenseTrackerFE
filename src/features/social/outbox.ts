import type { Message } from './socialService';

/** A message you sent that the server hasn't answered for yet. It is on screen from the moment you press Send. */
export type Outgoing = { key: number; body: string; error: string | null };

/** Adds newly read messages to the ones on screen, each once, in the order the server has them. */
export function mergeMessages(shown: Message[], incoming: Message[]): Message[] {
  const known = new Set(shown.map((m) => m.id));
  const added = incoming.filter((m) => !known.has(m.id));
  return added.length ? [...shown, ...added].sort((a, b) => a.id - b.id) : shown;
}

/**
 * Drops outgoing messages that turn up among the ones just read. The answer to a send can get lost or come late
 * although the message arrived, and it must not be on screen twice or look unsent. One arrival settles one message.
 */
export function settleArrived(outgoing: Outgoing[], arrived: Message[]): Outgoing[] {
  const bodies = arrived.filter((m) => m.mine && !m.sharedPost).map((m) => m.body);
  return outgoing.filter((o) => {
    const at = bodies.indexOf(o.body);
    if (at < 0) return true;
    bodies.splice(at, 1);
    return false;
  });
}
