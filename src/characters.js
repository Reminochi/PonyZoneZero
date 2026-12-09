function entries(rank, characters) {
  return characters.map(([name, attribute, specialty]) => ({
    id: name.toLowerCase().replaceAll(/[^a-z0-9]+/g, '-'),
    name,
    rank,
    attribute,
    specialty,
  }))
}

// Attributes and specialties follow the ZZZ 3.4 agent profiles.
export const sssTargets = entries('SSS', [
  ['Miyabi', 'Frost', 'Anomaly'],
  ['Ye Shunguang', 'Honed Edge', 'Attack'],
  ['Remielle', 'Lumiflux', 'Anomaly'],
  ['Sunbringer', 'Genesis Flare', 'Armorer'],
  ['Yixuan', 'Auric Ink', 'Rupture'],
])

export const sTargets = entries('S', [
  ['Alice', 'Physical', 'Anomaly'],
  ['Anby: Soldier 0', 'Electric', 'Attack'],
  ['Aria', 'Ether', 'Anomaly'],
  ['Astra Yao', 'Ether', 'Support'],
  ['Burnice', 'Fire', 'Anomaly'],
  ['Cissia', 'Electric', 'Attack'],
  ['Claret', 'Electric', 'Armorer'],
  ['Dialyn', 'Physical', 'Stun'],
  ['Ellen', 'Ice', 'Attack'],
  ['Evelyn', 'Fire', 'Attack'],
  ['Jane Doe', 'Physical', 'Anomaly'],
  ['Ju Fufu', 'Fire', 'Stun'],
  ['Kafka', 'Electric', 'Anomaly'],
  ['Lucia', 'Ether', 'Support'],
  ['Nangong Yu', 'Ether', 'Stun'],
  ['Norma', 'Fire', 'Stun'],
  ['Orphie & Magus', 'Fire', 'Attack'],
  ['Phoenix', 'Fire', 'Anomaly'],
  ['Promeia', 'Ice', 'Anomaly'],
  ['Qingyi', 'Electric', 'Stun'],
  ['Robin', 'Ether', 'Defense'],
  ['Roxy', 'Wind', 'Stun'],
  ['Seed', 'Electric', 'Attack'],
  ['Sigrid', 'Ice', 'Attack'],
  ['Sunna', 'Physical', 'Support'],
  ['Trigger', 'Electric', 'Stun'],
  ['Velina', 'Wind', 'Anomaly'],
  ['Vivian', 'Ether', 'Anomaly'],
  ['Yidhari', 'Ice', 'Rupture'],
  ['Yuzuha', 'Physical', 'Support'],
  ['Zhao', 'Ice', 'Defense'],
])

export const aTargets = entries('A', [
  ['Anby', 'Electric', 'Stun'],
  ['Corin', 'Physical', 'Attack'],
  ['Grace', 'Electric', 'Anomaly'],
  ['Koleda', 'Fire', 'Stun'],
  ['Lucy', 'Fire', 'Support'],
  ['Rina', 'Electric', 'Support'],
  ['Nekomata', 'Physical', 'Attack'],
  ['Nicole', 'Ether', 'Support'],
  ['Piper', 'Physical', 'Anomaly'],
  ['Pulchra', 'Physical', 'Stun'],
  ['Soldier 11', 'Fire', 'Attack'],
  ['Soukaku', 'Ice', 'Support'],
  ['Caesar', 'Physical', 'Defense'],
  ['Zhu Yuan', 'Ether', 'Attack'],
  ['Yanagi', 'Electric', 'Anomaly'],
])

export const roster = [...sssTargets, ...sTargets, ...aTargets]

// Old records can still contain rewards from the prototype pools.
export const legacyRoster = [
  ...entries('S', [['Ember Note'], ['Prism Vale'], ['Dusk Echo']]),
  ...entries('A', [['Morning Dew'], ['Clover Step']]),
]

export const characterById = new Map([...roster, ...legacyRoster].map(pony => [pony.id, pony]))
