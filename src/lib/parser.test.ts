import { describe, expect, it } from 'vitest'
import { parseSegment, parseText } from './parser'

describe('parseSegment', () => {
  it.each([
    // text, name, qty, unit, grams, guessed
    ['roti', 'roti', 1, '', null, true],
    ['2 roti', 'roti', 2, '', null, false],
    ['2 rotis', 'rotis', 2, '', null, false],
    ['2roti', 'roti', 2, '', null, false],
    ['two roti', 'roti', 2, '', null, false],
    ['a banana', 'banana', 1, '', null, false],
    ['an apple', 'apple', 1, '', null, false],
    ['ten almonds', 'almonds', 10, '', null, false],
    ['roti x2', 'roti', 2, '', null, false],
    ['roti × 2', 'roti', 2, '', null, false],
    ['150g paneer', 'paneer', 150, 'g', 150, false],
    ['paneer 150g', 'paneer', 150, 'g', 150, false],
    ['paneer 150 gms', 'paneer', 150, 'g', 150, false],
    ['1.5kg chicken', 'chicken', 1.5, 'kg', 1500, false],
    ['200 ml milk', 'milk', 200, 'ml', 200, false],
    ['1 bowl dal', 'dal', 1, 'bowl', null, false],
    ['1 bowl of curd', 'curd', 1, 'bowl', null, false],
    ['a bowl dal', 'dal', 1, 'bowl', null, false],
    ['katori dal', 'dal', 1, 'katori', null, true],
    ['dal 2 katori', 'dal', 2, 'katori', null, false],
    ['1/2 katori dal', 'dal', 0.5, 'katori', null, false],
    ['½ cup rice', 'rice', 0.5, 'cup', null, false],
    ['1½ cup rice', 'rice', 1.5, 'cup', null, false],
    ['1.5 cup rice', 'rice', 1.5, 'cup', null, false],
    ['half roti', 'roti', 0.5, '', null, false],
    ['half a roti', 'roti', 0.5, '', null, false],
    ['half plate poha', 'poha', 0.5, 'plate', null, false],
    ['2 and a half roti', 'roti', 2.5, '', null, false],
    ['ghee roti', 'ghee roti', 1, '', null, true],
    ['2 gulab jamun', 'gulab jamun', 2, '', null, false],
    ['no sugar chai', 'no sugar chai', 1, '', null, true],
    ['i had 2 idli for breakfast', 'idli', 2, '', null, false],
    ['200g', '', 200, 'g', 200, false],
    ['chicken 65', 'chicken 65', 1, '', null, true],
    ['gram flour', 'gram flour', 1, '', null, true],
  ])('%s', (text, name, qty, unit, grams, guessed) => {
    expect(parseSegment(text)).toMatchObject({ name, qty, unit, grams, guessed })
  })
})

describe('parseText', () => {
  it.each([
    ['2 roti and dal', ['roti', 'dal']],
    ['2 roti, dal, 150g paneer', ['roti', 'dal', 'paneer']],
    ['dal + rice & curd', ['dal', 'rice', 'curd']],
    ['poha\nchai', ['poha', 'chai']],
    ['bread and, , butter,', ['bread', 'butter']],
    ['sandwich', ['sandwich']],
  ])('splits %j', (text, names) => {
    expect(parseText(text).map((p) => p.name)).toEqual(names)
  })

  it.each(['', '   ', ' , '])('gives nothing for %j', (text) => {
    expect(parseText(text)).toEqual([])
  })
})

describe('number formats', () => {
  it.each([
    ['1,000 ml milk', 1000, 'ml', 'milk'],
    ['1 1/2 cup dal', 1.5, 'cup', 'dal'],
    ['one and a half roti', 1.5, '', 'roti'],
    ['2 x roti', 2, '', 'roti'],
    ['2x roti', 2, '', 'roti'],
  ])('%s', (text, qty, unit, name) => {
    expect(parseText(text)).toMatchObject([{ qty, unit, name }])
  })
})

it('keeps a comma without a space as two foods', () => {
  expect(parseText('roti 2,150g paneer')).toMatchObject([{ name: 'roti', qty: 2 }, { name: 'paneer', grams: 150 }])
  expect(parseText('2 roti, 1,000 ml milk')).toMatchObject([{ name: 'roti', qty: 2 }, { name: 'milk', grams: 1000 }])
})
