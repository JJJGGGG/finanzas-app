import { categoryLabel, messages } from './index';

describe('categoryLabel', () => {
  it('shows the stored Spanish category as is in Spanish', () => {
    expect(categoryLabel(messages.es, 'Comida')).toBe('Comida');
  });

  it('translates the stored category in English', () => {
    expect(categoryLabel(messages.en, 'Comida')).toBe('Food');
  });

  it('falls back to the stored value for an unknown category', () => {
    expect(categoryLabel(messages.en, 'Transporte')).toBe('Transporte');
  });
});
