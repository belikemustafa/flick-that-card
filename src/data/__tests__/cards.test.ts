import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { ALL_CARDS, CARDS_BY_ID, CARDS_BY_SERIES, PRESET_SQUADS } from '../cards/index';
import { ELEMENT_META, SERIES_LIST } from '../types';

describe('80-Card Anime Catalog Integrity', () => {
  it('contains exactly 80 cards with 10 characters per anime series', () => {
    expect(ALL_CARDS).toHaveLength(80);
    expect(SERIES_LIST).toHaveLength(8);
    for (const series of SERIES_LIST) {
      expect(CARDS_BY_SERIES[series], `series ${series} count`).toHaveLength(10);
    }
  });

  it('has unique card ids and sequential collector numbers 001/080..080/080', () => {
    const ids = new Set(ALL_CARDS.map((c) => c.id));
    expect(ids.size).toBe(80);
    expect(Object.keys(CARDS_BY_ID)).toHaveLength(80);

    ALL_CARDS.forEach((card, idx) => {
      const expectedNum = `${String(idx + 1).padStart(3, '0')}/080`;
      expect(card.number).toBe(expectedNum);
    });
  });

  it('gives every card valid stats, 3 attacks, and 1 defend skill', () => {
    const validElements = new Set(Object.keys(ELEMENT_META));

    for (const card of ALL_CARDS) {
      expect(card.hp, `${card.id} hp`).toBeGreaterThanOrEqual(125);
      expect(card.hp, `${card.id} hp`).toBeLessThanOrEqual(175);
      expect(card.speed, `${card.id} speed`).toBeGreaterThanOrEqual(1);
      expect(card.speed, `${card.id} speed`).toBeLessThanOrEqual(10);
      expect([1, 2, 3]).toContain(card.flickCost);

      expect(validElements.has(card.type)).toBe(true);
      expect(validElements.has(card.weakness)).toBe(true);
      expect(validElements.has(card.resistance)).toBe(true);
      expect(card.weakness).not.toBe(card.type);
      expect(card.resistance).not.toBe(card.type);
      expect(card.weakness).not.toBe(card.resistance);

      expect(card.attacks).toHaveLength(3);
      expect(card.attacks[0].cost).toBe(1);
      expect(card.attacks[1].cost).toBe(2);
      expect([3, 4]).toContain(card.attacks[2].cost);
      for (const atk of card.attacks) {
        expect(atk.name.trim().length).toBeGreaterThan(2);
        expect(atk.damage).toBeGreaterThan(0);
        expect(atk.description.trim().length).toBeGreaterThan(4);
      }

      expect(card.defend.cost).toBe(1);
      expect(card.defend.shield).toBeGreaterThanOrEqual(30);
      expect(card.defend.shield).toBeLessThanOrEqual(60);
      expect(card.defend.name.trim().length).toBeGreaterThan(2);
    }
  });

  it('bundles 8 local Ace artworks on disk and valid HTTPS URLs for all 72 other cards', () => {
    const aceCards = ALL_CARDS.filter((c) => c.isAceArt);
    expect(aceCards).toHaveLength(8);

    for (const card of ALL_CARDS) {
      if (card.isAceArt) {
        expect(card.artUrl.startsWith('./art/')).toBe(true);
        const diskPath = path.resolve(process.cwd(), 'public', card.artUrl.replace(/^\.\//, ''));
        expect(fs.existsSync(diskPath), `missing Ace art ${diskPath}`).toBe(true);
      } else {
        expect(card.artUrl.startsWith('https://')).toBe(true);
      }
    }
  });

  it('defines 8 valid mono-anime preset squads (3 distinct cards each)', () => {
    expect(PRESET_SQUADS).toHaveLength(8);
    for (const preset of PRESET_SQUADS) {
      expect(preset.cardIds).toHaveLength(3);
      expect(new Set(preset.cardIds).size).toBe(3);
      for (const id of preset.cardIds) {
        const card = CARDS_BY_ID[id];
        expect(card, `preset ${preset.id} card ${id}`).toBeDefined();
        expect(card.series).toBe(preset.series);
      }
    }
  });
});
