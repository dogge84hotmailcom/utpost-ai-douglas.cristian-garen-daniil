import { describe, it, expect } from 'vitest'
import { walkingMinutes, formatDuration } from './duration'

describe('walkingMinutes', () => {
  it('ger 15 minuter per kilometer för en lätt guide', () => {
    expect(walkingMinutes(4, 'lätt')).toBe(60)
  })

  it('ger 25 procent längre tid för en medelsvår guide', () => {
    expect(walkingMinutes(4, 'medel')).toBe(75)
  })

  it('ger 50 procent längre tid för en svår guide', () => {
    expect(walkingMinutes(4, 'svår')).toBe(90)
  })

  it('räknar en okänd svårighetsgrad som lätt', () => {
    expect(walkingMinutes(4, 'okänd')).toBe(60)
  })

  it('ger noll minuter för en guide utan längd', () => {
    expect(walkingMinutes(0, 'svår')).toBe(0)
  })

  it('lägger till rast för en guide på exakt 15 km', () => {
    expect(walkingMinutes(15, 'lätt')).toBe(255)
  })

  it('lägger till 30 minuters rast för en guide som är längre än 15 km', () => {
    expect(walkingMinutes(16, 'lätt')).toBe(270)
  })

  it('lägger till rast strax över 15 km och avrundar uppåt', () => {
    // 15,1 × 15 = 226,5 min, plus rast 30 = 256,5 min, uppåt till 270
    expect(walkingMinutes(15.1, 'lätt')).toBe(270)
  })

  it('lägger till rast även för en lång svår guide', () => {
    expect(walkingMinutes(20, 'svår')).toBe(480)
  })

  it('avrundar uppåt till hel kvart', () => {
    expect(walkingMinutes(1.5, 'medel')).toBe(30)
  })

  it('avrundar uppåt när tiden ligger exakt mitt mellan två kvartar', () => {
    expect(walkingMinutes(0.5, 'lätt')).toBe(15)
  })

  it('avrundar uppåt även när tiden ligger under en halv kvart', () => {
    // 0,4 × 15 = 6 min
    expect(walkingMinutes(0.4, 'lätt')).toBe(15)
  })
})

describe('formatDuration', () => {
  it('visar noll minuter som "0 min"', () => {
    expect(formatDuration(0)).toBe('0 min')
  })

  it('visar tider under en timme i minuter', () => {
    expect(formatDuration(45)).toBe('45 min')
  })

  it('visar 59 minuter utan timmar', () => {
    expect(formatDuration(59)).toBe('59 min')
  })

  it('visar exakt en timme utan minuter', () => {
    expect(formatDuration(60)).toBe('1 h')
  })

  it('visar en timme och en minut med både timmar och minuter', () => {
    expect(formatDuration(61)).toBe('1 h 1 min')
  })

  it('visar timmar och minuter tillsammans', () => {
    expect(formatDuration(150)).toBe('2 h 30 min')
  })

  it('visar jämna timmar utan minuter', () => {
    expect(formatDuration(180)).toBe('3 h')
  })
})
