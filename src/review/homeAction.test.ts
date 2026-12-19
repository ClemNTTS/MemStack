import assert from 'node:assert/strict'
import test from 'node:test'
import { todayLesson } from '../data/todayLesson.ts'
import { homeAction } from './homeAction.ts'

test('home prioritizes pending cards, then due reviews, then the next lesson', () => {
  assert.equal(homeAction(1, 8, todayLesson).route, '/today?start=cards')
  assert.equal(homeAction(0, 8, todayLesson).route, '/reviews?start=cards')
  assert.equal(homeAction(0, 0, todayLesson).route, '/today?start=lesson')
})

test('completing the active course leaves all pending and due cards accessible', () => {
  assert.equal(homeAction(1, 3).route, '/today?start=cards')
  assert.equal(homeAction(0, 3).route, '/reviews?start=cards')
  assert.equal(homeAction(0, 0).route, '/courses')
})
