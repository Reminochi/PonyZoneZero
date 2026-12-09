import { aTargets, characterById, sTargets, sssTargets } from './characters.js'
import { loadPullHistory, unrevealedPulls } from './profile.js'
import { basePercent, boostedShare, eventChance, hardPity, increasePerPull, softPity, sssPairChance } from './pulls.js'

const historyPageSize = 8
const pullDate = new Intl.DateTimeFormat('en', { dateStyle: 'medium', timeStyle: 'short' })

export function setupDetails(getSelection) {
  const screen = document.querySelector('#pull-details')
  const description = document.querySelector('#details-description')
  const history = document.querySelector('#details-history')
  const descriptionTab = document.querySelector('#description-tab')
  const historyTab = document.querySelector('#history-tab')
  const message = document.querySelector('#history-message')
  const rows = document.querySelector('#history-rows')
  const table = rows.closest('table')
  const pager = document.querySelector('.history-pager')
  const pageLabel = document.querySelector('#history-page')
  const older = document.querySelector('#history-next')
  const newer = document.querySelector('#history-previous')
  let historyPage = 0
  let lastRequest = 0

  document.querySelector('#pity-rule').textContent =
    `The card event starts at ${basePercent}%. Soft pity begins on pull ${softPity} at ${(eventChance(softPity - 1) * 100).toFixed(1)}% and adds ${increasePerPull} percentage points with each pull until hard pity. Pull ${hardPity} guarantees the event. Each event resets the counter, and switching targets preserves your progress.`
  document.querySelector('#card-rule').textContent =
    `Every event contains at least one card showing your featured SSS target. Two SSS cards award one copy of that target. Without an active SSS guarantee, this happens in ${sssPairChance * 100}% of events. A mixed pair awards the S character and guarantees two SSS cards at the next event, even if you change targets.`
  document.querySelector('#boost-rule').textContent =
    `The two boosted characters share ${boostedShare * 100}% of S-card outcomes equally. The rest of the S pool shares the remaining ${(1 - boostedShare) * 100}%.`

  const rankList = document.querySelector('#details-roster')
  for (const [rank, characters] of [['SSS', sssTargets], ['S', sTargets], ['A', aTargets]]) {
    const group = document.createElement('section')
    const heading = document.createElement('h4')
    const names = document.createElement('ul')
    group.dataset.rank = rank
    heading.textContent = `${rank}-Rank`
    for (const { name, attribute, specialty } of characters) {
      const character = document.createElement('li')
      const label = document.createElement('span')
      label.textContent = name
      const traits = document.createElement('small')
      traits.textContent = `${attribute} · ${specialty}`
      character.append(label, traits)
      names.append(character)
    }
    group.append(heading, names)
    rankList.append(group)
  }

  function renderSelection() {
    const { targetId, boostIds } = getSelection()
    document.querySelector('#details-target').textContent = characterById.get(targetId).name
    document.querySelector('#details-boosted').textContent = boostIds.map(id => characterById.get(id).name).join(' / ')
  }

  async function renderHistory(page) {
    const request = ++lastRequest
    newer.disabled = older.disabled = true
    if (table.hidden) {
      message.hidden = false
      message.textContent = 'Loading pull history…'
    }
    try {
      const result = await loadPullHistory(page, historyPageSize)
      if (request !== lastRequest) return
      historyPage = result.page
      rows.replaceChildren(...result.entries.map(entry => {
        const row = document.createElement('tr')
        row.dataset.rank = entry.rank
        const reward = row.insertCell()
        reward.textContent = characterById.get(entry.rewardId)?.name ?? entry.rewardId
        const rank = row.insertCell()
        rank.className = 'history-rank'
        rank.textContent = entry.rank
        const target = row.insertCell()
        target.textContent = characterById.get(entry.targetId)?.name ?? '—'
        const date = row.insertCell()
        if (Number.isFinite(entry.playedAt)) {
          const time = document.createElement('time')
          time.dateTime = new Date(entry.playedAt).toISOString()
          time.textContent = pullDate.format(entry.playedAt)
          date.append(time)
        } else {
          date.textContent = '—'
        }
        return row
      }))
      table.hidden = !result.pages
      pager.hidden = result.pages <= 1
      message.hidden = Boolean(result.pages)
      message.textContent = 'No pulls recorded yet. History updates when you continue from the results screen.'
      pageLabel.textContent = `Page ${historyPage + 1} of ${result.pages}`
      newer.disabled = historyPage === 0
      older.disabled = historyPage + 1 >= result.pages
    } catch {
      if (request !== lastRequest) return
      table.hidden = true
      pager.hidden = true
      message.textContent = 'Could not load pull history. Open Pull History again to retry.'
      message.hidden = false
    }
  }

  function render(profile) {
    const { misses, guaranteedSSS } = profile.progress
    const hiddenCards = unrevealedPulls(profile).some(result => result.cards)
    const remaining = hardPity - misses
    document.querySelector('#next-event-chance').textContent = hiddenCards
      ? 'Reveal in progress'
      : `${(eventChance(misses) * 100).toFixed(1)}% · within ${remaining} ${remaining === 1 ? 'pull' : 'pulls'}`
    document.querySelector('#details-guarantee').textContent = hiddenCards
      ? 'Reveal in progress'
      : guaranteedSSS ? 'Active for the next event' : 'Inactive'
    if (!screen.hidden && !history.hidden) renderHistory(historyPage)
  }

  function selectHistory(showHistory) {
    description.hidden = showHistory
    history.hidden = !showHistory
    descriptionTab.setAttribute('aria-pressed', String(!showHistory))
    historyTab.setAttribute('aria-pressed', String(showHistory))
    if (showHistory) renderHistory(0)
  }

  descriptionTab.addEventListener('click', () => selectHistory(false))
  historyTab.addEventListener('click', () => selectHistory(true))
  newer.addEventListener('click', () => renderHistory(historyPage - 1))
  older.addEventListener('click', () => renderHistory(historyPage + 1))

  return {
    render,
    open() {
      renderSelection()
      if (!history.hidden) renderHistory(0)
    },
  }
}
