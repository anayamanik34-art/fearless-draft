const SPECIAL_CHAMPION_IDS: Record<string, string> = {
  Wukong: 'MonkeyKing',
  'Nunu & Willump': 'Nunu',
  'Renata Glasc': 'Renata',
  LeBlanc: 'Leblanc',
  "Kai'Sa": 'Kaisa',
  "Kha'Zix": 'Khazix',
  "Cho'Gath": 'Chogath',
  "Vel'Koz": 'Velkoz',
  "Bel'Veth": 'Belveth',
  "Kog'Maw": 'KogMaw',
  "Rek'Sai": 'RekSai',
  "K'Sante": 'KSante',
}

export function championImage(name: string): string {
  return SPECIAL_CHAMPION_IDS[name] ?? name.replace(/[\s'.]/g, '')
}