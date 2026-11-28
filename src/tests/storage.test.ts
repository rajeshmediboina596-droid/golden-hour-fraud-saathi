import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { initialState, reducer } from '../lib/flow';
import * as storage from '../lib/storage';
import { NOW } from './fixtures';

class MemStore {
  data = new Map<string, string>();
  getItem(k: string) {
    return this.data.has(k) ? this.data.get(k)! : null;
  }
  setItem(k: string, v: string) {
    this.data.set(k, v);
  }
  removeItem(k: string) {
    this.data.delete(k);
  }
}

describe('storage (localStorage only)', () => {
  let mem: MemStore;
  beforeEach(() => {
    mem = new MemStore();
    storage.setBackend(mem);
  });
  afterEach(() => storage.setBackend(undefined));

  it('persists language with a safe fallback', () => {
    expect(storage.loadLang()).toBe('hi');
    expect(storage.loadLang('en')).toBe('en');
    storage.saveLang('te');
    expect(storage.loadLang()).toBe('te');
    mem.setItem(storage.KEYS.lang, 'xx');
    expect(storage.loadLang('kn')).toBe('kn');
  });

  it('persists and sanitises the acknowledgement number', () => {
    expect(storage.loadAck()).toBe('');
    storage.saveAck('31211230012345<script>');
    expect(storage.loadAck()).toBe('31211230012345script');
    storage.saveAck('   ');
    expect(storage.loadAck()).toBe('');
  });

  it('persists follow-up checklist and sound preference', () => {
    expect(storage.loadSteps()).toEqual([]);
    storage.saveSteps([true, false, true]);
    expect(storage.loadSteps()).toEqual([true, false, true]);
    mem.setItem(storage.KEYS.steps, '{bad json');
    expect(storage.loadSteps()).toEqual([]);
    mem.setItem(storage.KEYS.steps, '{"a":1}');
    expect(storage.loadSteps()).toEqual([]);
    expect(storage.loadSound()).toBe(true);
    storage.saveSound(false);
    expect(storage.loadSound()).toBe(false);
    expect(storage.loadScale()).toBe(1);
    storage.saveScale(1.3);
    expect(storage.loadScale()).toBe(1.3);
    mem.setItem(storage.KEYS.scale, '9');
    expect(storage.loadScale()).toBe(1);
  });

  it('saves started conversations (normalising transient phases) and restores them', () => {
    expect(storage.saveFlow(initialState)).toBe(false);
    let s = reducer(initialState, { type: 'USER_INPUT', text: 'Abhi SBI se call aaya, 24,999 kat gaye', now: NOW });
    expect(storage.saveFlow(s)).toBe(true);
    expect(storage.loadFlow()?.phase).toBe(s.phase);
    const listening = reducer(s, { type: 'START_LISTENING' });
    expect(storage.saveFlow(listening)).toBe(true);
    expect(storage.loadFlow()?.phase).toBe(s.phase);
    s = reducer(reducer(reducer(s, { type: 'SKIP' }), { type: 'SKIP' }), { type: 'CONFIRM' });
    expect(s.phase).toBe('result');
    expect(storage.saveFlow(s)).toBe(true);
    expect(storage.loadFlow()?.fields.amount).toBe(24999);
    mem.setItem(storage.KEYS.state, '{"v":2}');
    expect(storage.loadFlow()).toBeUndefined();
    mem.setItem(storage.KEYS.state, 'nope');
    expect(storage.loadFlow()).toBeUndefined();
  });

  it('clearAll deletes personal data but keeps preferences', () => {
    storage.saveLang('kn');
    storage.saveAck('123');
    storage.saveSteps([true]);
    storage.clearAll();
    expect(storage.loadAck()).toBe('');
    expect(storage.loadSteps()).toEqual([]);
    expect(storage.loadLang()).toBe('kn');
  });

  it('never throws when storage is broken', () => {
    storage.setBackend({
      getItem() {
        throw new Error('denied');
      },
      setItem() {
        throw new Error('quota');
      },
      removeItem() {
        throw new Error('denied');
      },
    });
    expect(storage.read('x')).toBeNull();
    expect(storage.write('x', 'y')).toBe(false);
    expect(() => storage.remove('x')).not.toThrow();
    expect(storage.loadFlow()).toBeUndefined();
  });

  it('works when no storage exists at all (node)', () => {
    storage.setBackend(undefined);
    expect(storage.read('x')).toBeNull();
    expect(storage.write('x', 'y')).toBe(true);
  });
});
