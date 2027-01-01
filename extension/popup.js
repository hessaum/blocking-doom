const field = document.querySelector('#names'), said = document.querySelector('output')
chrome.storage.local.get('names').then(({ names = [] }) => { field.value = names.join(', ') })
field.addEventListener('input', () => { said.textContent = '' })
document.querySelector('form').addEventListener('submit', async (e) => {
  e.preventDefault()
  const names = field.value.toLowerCase().split(/[\s,]+/).map((n) => n.replace(/^@/, '')).filter(Boolean)
  const bad = names.find((n) => !/^[\w.]{1,30}$/.test(n))
  if (bad) { said.textContent = `“${bad}” is not a username`; return }
  await chrome.storage.local.set({ names: [...new Set(names)] })
  field.value = [...new Set(names)].join(', ')
  said.textContent = 'Saved'
})
