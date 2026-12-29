import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import vm from 'node:vm'

const rows = []
const choices = ['Mr.', 'Mrs', 'Ms.', 'Miss', 'Mx.', 'Dr.', 'Prof.', 'Pundit.', 'Other', 'No Title']
const partnerChoices = choices.map(t => ['Mrs', 'Miss'].includes(t) ? t + '.' : t)
const form = {
  getResponses: () => rows,
  isAcceptingResponses: () => true,
  getItemById(id) {
    const question = {
      createResponse(value) {
        if (id === 548158893 && !choices.includes(value)) throw Error()
        if (id === 910236973 && !partnerChoices.includes(value)) throw Error()
        return { getItem: () => ({ getId: () => id }), getResponse: () => value }
      }
    }
    if (id === 548158893) return { asListItem: () => question }
    if (id === 910236973) return { asListItem: () => question }
    return { asTextItem: () => question }
  },
  createResponse() {
    const answers = []
    return {
      withItemResponse(answer) { answers.push(answer) },
      getItemResponses: () => answers,
      submit() { rows.push(this); return this },
      getId: () => 'saved'
    }
  }
}
const context = vm.createContext({
  FormApp: { openById: () => form },
  LockService: { getScriptLock: () => ({ tryLock: () => true, releaseLock() {} }) },
  ContentService: { MimeType: {}, createTextOutput: s => ({ setMimeType: () => JSON.parse(s) }) }
})
vm.runInContext(readFileSync(new URL('../apps-script/Code.gs', import.meta.url), 'utf8'), context)
export function post(contents) {
  return context.doPost({postData: {contents, length: contents.length}})
}
if (import.meta.main || process.argv[1]?.endsWith('/script.mjs')) {
  const send = values => post(JSON.stringify({id: crypto.randomUUID(), values})).ok
  const guest = {guestTitle:'Mrs', guestFirst:'A', guestLast:'B', email:'test@example.org',
    phone:'4165550101', line1:'Example', city:'Toronto', region:'ON', zip:'A1A', country:'Canada'}
  assert.equal(send({...guest, phone:'123'}), false)
  assert.equal(send({...guest, guestTitle:'Mrs.'}), false)
  assert.equal(send(guest), true)
  assert.equal(send(guest), true)
  assert.equal(rows.length, 1)
  assert.equal(send({...guest, partnerTitle:'Mrs.', partnerFirst:'C', partnerLast:'D', line2:'Unit'}), true)
  assert.deepEqual(rows[1].getItemResponses().map(a => a.getItem().getId()), [
    548158893,7884946,1960218878,469511670,812832094,2066898817,978178650,1718592744,
    1097469447,762943557,1850318472,910236973,1040390363,840919405
  ])
  form.createResponse = () => { throw Error() }
  assert.equal(send({...guest,guestLast:'Failure'}), false)
  console.log('Script checks passed')
}
