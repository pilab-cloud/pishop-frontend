import assert from 'node:assert/strict'
import { describe, it } from 'node:test'

import {
  clusterFoxPostPoints,
  filterFoxPostPoints,
  formatOpeningHoursSummary,
  foxPostPointToSavedInput,
  isOpen247,
  matchesFoxPostPoint,
  savedPointToFoxPostPoint,
  stripFindMeHtml,
  type FoxPostPoint,
} from './foxpost.ts'

const SAMPLE_POINTS: FoxPostPoint[] = [
  {
    place_id: 569257,
    operator_id: 'hu668',
    name: 'FOXPOST A-BOX Fonyód Spar',
    address: '8640 Fonyód, Ady Endre utca 9.',
    zip: '8640',
    city: 'Fonyód',
    street: 'Ady Endre utca 9.',
    geolat: 46.749432,
    geolng: 17.558973,
    variant: 'FOXPOST A-BOX',
    depot: 'Székesfehérvár',
    isOutdoor: true,
    cardPayment: true,
    open: {
      hetfo: '00:00-24:00',
      kedd: '00:00-24:00',
      szerda: '00:00-24:00',
      csutortok: '00:00-24:00',
      pentek: '00:00-24:00',
      szombat: '00:00-24:00',
      vasarnap: '00:00-24:00',
    },
  },
  {
    place_id: 1543845,
    operator_id: 'hu10526',
    name: 'FOXPOST Z-BOX Baja Szatmári',
    address: '6500 Baja, Szegedi út 84.',
    zip: '6500',
    city: 'Baja',
    street: 'Szegedi út 84.',
    geolat: 46.18483,
    geolng: 18.97751,
    variant: 'FOXPOST Z-BOX',
    depot: 'Pécs',
    isOutdoor: true,
    cardPayment: false,
    open: {
      hetfo: '00:00-23:59 ',
      kedd: '00:00-23:59 ',
      szerda: '00:00-23:59 ',
      csutortok: '00:00-23:59 ',
      pentek: '00:00-23:59 ',
      szombat: '00:00-23:59 ',
      vasarnap: '00:00-23:59 ',
    },
  },
  {
    place_id: 40612,
    operator_id: '40612',
    name: 'Packeta Z-Pont Aniko méteraru',
    address: '5440 Kunszentmárton, Móricz Zsigmond u. 2.',
    zip: '5440',
    city: 'Kunszentmárton',
    street: 'Móricz Zsigmond u. 2.',
    geolat: 46.84168,
    geolng: 20.28866,
    variant: 'Packeta Z-Pont',
    depot: 'H67-109-40612',
    isOutdoor: false,
    cardPayment: false,
    cashPayment: true,
    open: {
      hetfo: '08:00-17:00',
      kedd: '08:00-17:00',
      szerda: '08:00-17:00',
      csutortok: '08:00-17:00',
      pentek: '08:00-17:00',
      szombat: '08:00-11:00',
      vasarnap: '',
    },
  },
]

describe('foxpost helpers', () => {
  it('matches points by operator_id or place_id', () => {
    assert.equal(matchesFoxPostPoint(SAMPLE_POINTS[0], 'hu668'), true)
    assert.equal(matchesFoxPostPoint(SAMPLE_POINTS[0], '569257'), true)
    assert.equal(matchesFoxPostPoint(SAMPLE_POINTS[0], 'hu999'), false)
  })

  it('filters points by search, variant, 24/7, and card payment', () => {
    assert.equal(filterFoxPostPoints(SAMPLE_POINTS, { search: '40612' }).length, 1)
    assert.equal(filterFoxPostPoints(SAMPLE_POINTS, { search: '8640' }).length, 1)
    assert.equal(filterFoxPostPoints(SAMPLE_POINTS, { variant: 'a-box' }).length, 1)
    assert.equal(filterFoxPostPoints(SAMPLE_POINTS, { variant: 'z-box' }).length, 1)
    assert.equal(filterFoxPostPoints(SAMPLE_POINTS, { variant: 'z-pont' }).length, 1)
    assert.equal(filterFoxPostPoints(SAMPLE_POINTS, { open247Only: true }).length, 2)
    assert.equal(filterFoxPostPoints(SAMPLE_POINTS, { cardPaymentOnly: true }).length, 1)
  })

  it('clusters dense points at low zoom and unclusters at high zoom', () => {
    const dense: FoxPostPoint[] = Array.from({ length: 120 }, (_, i) => ({
      ...SAMPLE_POINTS[0],
      place_id: 1000 + i,
      operator_id: `hu${1000 + i}`,
      geolat: 47.49 + (i % 10) * 0.001,
      geolng: 19.04 + Math.floor(i / 10) * 0.001,
    }))

    const lowZoom = clusterFoxPostPoints(dense, 8)
    assert.ok(lowZoom.length < dense.length)
    assert.ok(lowZoom.some((c) => c.isCluster && c.count > 1))

    const highZoom = clusterFoxPostPoints(dense, 14)
    assert.equal(highZoom.length, dense.length)
    assert.ok(highZoom.every((c) => !c.isCluster))
  })

  it('strips html from findme safely', () => {
    const cleaned = stripFindMeHtml('<p>Bejáratnál található.</p><br/><b>Fizetés:</b>&nbsp;Kártya &amp; link')
    assert.equal(cleaned, 'Bejáratnál található.\nFizetés: Kártya & link')
  })

  it('detects 24/7 opening hours and summarizes schedules', () => {
    assert.equal(isOpen247(SAMPLE_POINTS[0]), true)
    assert.equal(isOpen247(SAMPLE_POINTS[1]), true)
    assert.equal(isOpen247(SAMPLE_POINTS[2]), false)
    assert.equal(formatOpeningHoursSummary(SAMPLE_POINTS[0].open), '0-24 (Mon-Sun)')
    assert.equal(
      formatOpeningHoursSummary(SAMPLE_POINTS[2].open),
      'Mon-Fri: 08:00-17:00 • Sat: 08:00-11:00',
    )
  })

  it('converts between FoxPostPoint and SavedPickupPoint', () => {
    const input = foxPostPointToSavedInput(SAMPLE_POINTS[0], 'Home locker')
    assert.equal(input.provider, 'foxpost')
    assert.equal(input.operatorId, 'hu668')
    assert.equal(input.label, 'Home locker')

    const roundTrip = savedPointToFoxPostPoint({
      ...input,
      lat: input.lat ?? null,
      lng: input.lng ?? null,
      savedAt: '2026-12-27T00:00:00Z',
    })
    assert.equal(roundTrip.operator_id, 'hu668')
    assert.equal(roundTrip.city, 'Fonyód')
    assert.equal(roundTrip.isOutdoor, true)
  })
})
