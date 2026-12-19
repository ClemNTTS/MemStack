import { accountProgressKey } from './merge.ts'

export function deviceKeys(uid: string) {
  const account = encodeURIComponent(uid)
  return {
    progress: accountProgressKey(uid),
    course: 'memstack.learning-preference.v1.' + uid,
    goal: 'memstack.learning-goal.v1.' + uid,
    lesson: 'memstack.lesson-draft.v1.' + uid + '.',
    text: 'memstack.challengeDraft.v1:' + account + ':',
    choices: 'memstack.challengeChoices.v1:' + account + ':',
  }
}

export function localAccountData(uid: string, local: Storage, session: Storage) {
  const data: Record<string, string> = {}
  const keys = deviceKeys(uid)
  for (const storage of [local, session]) {
    for (let index = 0; index < storage.length; index++) {
      const key = storage.key(index)!
      if (key.startsWith(keys.lesson) || (storage === local && (
        [keys.progress, keys.course, keys.goal].includes(key)
        || key.startsWith(keys.text) || key.startsWith(keys.choices)
      ))) data[key] = storage.getItem(key)!
    }
  }
  return data
}
