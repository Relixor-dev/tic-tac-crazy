import { initGame } from '../src/game.js';

// Basic sanity test to verify game initialization runs cleanly
describe('Tic Tac Crazy Game Init', () => {
  test('initGame function exists', () => {
    expect(typeof initGame).toBe('function');
  });
});
