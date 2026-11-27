/** tokenStore 单测：只存内存，读写与清空行为。 */
import { describe, expect, it, vi } from 'vitest';
import { clearToken, getToken, setToken } from '../src/lib/tokenStore';

describe('tokenStore', () => {
  it('set/get/clear 只动内存，不碰存储', () => {
    const setItemSpy = vi.spyOn(Storage.prototype, 'setItem');
    setToken('t-1');
    expect(getToken()).toBe('t-1');
    clearToken();
    expect(getToken()).toBeNull();
    expect(setItemSpy).not.toHaveBeenCalled();
    setItemSpy.mockRestore();
  });
});
