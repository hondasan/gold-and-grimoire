import {
  ArmorItem,
  AttackSpell,
  DefenseSpell,
  EquipmentOrSpell,
  FieldItem,
  FieldSpell,
  ItemRarity,
  WeaponItem,
} from '../types/game';

export const WEAPONS: WeaponItem[] = [
  {
    id: 'w_iron_blade',
    kind: 'WEAPON',
    name: '紅鉄の魔剣・クリムゾン',
    flavor: '鍛冶師が血鉄で打った初級魔剣。微かな紅の閃光を放つ。',
    price: 350,
    atBonus: 6,
    mgBonus: 1,
    spBonus: 0,
    tier: 1,
    effect: 'NONE',
  },
  {
    id: 'w_shadow_dagger',
    kind: 'WEAPON',
    name: '夜叉の双短剣・月影',
    flavor: '影に溶ける漆黒の双刃。手数と素早さで相手を翻弄する。',
    price: 420,
    atBonus: 5,
    mgBonus: 0,
    spBonus: 5,
    tier: 1,
    effect: 'CRIT_BOOST',
  },
  {
    id: 'w_ignis_wand',
    kind: 'WEAPON',
    name: '紅蓮の業火杖・イグニス',
    flavor: '封じられた炎精霊が宿る魔杖。魔力を爆発的に増幅する。',
    price: 450,
    atBonus: 2,
    mgBonus: 8,
    spBonus: 1,
    tier: 1,
    effect: 'MAGIC_BLADE',
  },
  {
    id: 'w_silver_lance',
    kind: 'WEAPON',
    name: '白銀の聖槍・シュヴァルツ',
    flavor: '闇を切り裂く白銀の突槍。安定感のある一撃を繰り出す。',
    price: 500,
    atBonus: 8,
    mgBonus: 2,
    spBonus: 2,
    tier: 1,
    effect: 'NONE',
  },
  {
    id: 'w_dainsleif',
    kind: 'WEAPON',
    name: '漆黒の魔剣ダインスレイヴ',
    flavor: '一度抜けば勝利まで鞘に収まらぬと謳われる呪われた魔剣。',
    price: 950,
    atBonus: 15,
    mgBonus: 4,
    spBonus: 2,
    tier: 2,
    effect: 'CRIT_BOOST',
  },
  {
    id: 'w_tempest_twin',
    kind: 'WEAPON',
    name: '蒼穹の双刃テンペスト',
    flavor: '嵐の竜巻を斬り裂く二対の蒼剣。神速の連撃を生む。',
    price: 1050,
    atBonus: 13,
    mgBonus: 2,
    spBonus: 9,
    tier: 2,
    effect: 'CRIT_BOOST',
  },
  {
    id: 'w_thanatos_scythe',
    kind: 'WEAPON',
    name: '終焉の大鎌タナトス',
    flavor: '敵の生命力を刈り取り、持ち主の傷を癒やす冥府の大鎌。',
    price: 1150,
    atBonus: 14,
    mgBonus: 8,
    spBonus: 3,
    tier: 2,
    effect: 'LIFESTEAL',
  },
  {
    id: 'w_necronomicon',
    kind: 'WEAPON',
    name: '深淵の魔導書ネクロノミコン',
    flavor: '禁断の古文書。開くだけで周囲の大気が凍りつく魔力を放つ。',
    price: 1100,
    atBonus: 4,
    mgBonus: 17,
    spBonus: 3,
    tier: 2,
    effect: 'MAGIC_BLADE',
  },
  {
    id: 'w_longinus',
    kind: 'WEAPON',
    name: '虚無の穿槍ロンギヌス',
    flavor: 'あらゆる鉄壁を貫通する螺旋の聖魔槍。防御を紙のように裂く。',
    price: 1250,
    atBonus: 16,
    mgBonus: 5,
    spBonus: 4,
    tier: 2,
    effect: 'PIERCE_DF',
  },
  {
    id: 'w_muramasa',
    kind: 'WEAPON',
    name: '妖刀・紅蓮村正',
    flavor: '斬りつけた者の魔力と血を吸う東方の妖刀。切れ味は極限。',
    price: 1300,
    atBonus: 18,
    mgBonus: 3,
    spBonus: 6,
    tier: 2,
    effect: 'LIFESTEAL',
  },
  {
    id: 'w_balmung',
    kind: 'WEAPON',
    name: '黒龍の断罪大剣バルムンク',
    flavor: '古の黒龍の牙から鍛えられた巨剣。一振りで大地を砕く。',
    price: 2100,
    atBonus: 27,
    mgBonus: 6,
    spBonus: 2,
    tier: 3,
    effect: 'CRIT_BOOST',
  },
  {
    id: 'w_astral_blade',
    kind: 'WEAPON',
    name: '星屑の聖剣アストラルブレイド',
    flavor: '墜ちた流星を鍛え上げた聖剣。魔王の闇をも打ち払う輝き。',
    price: 2300,
    atBonus: 24,
    mgBonus: 14,
    spBonus: 8,
    tier: 3,
    effect: 'DARK_LORD_SLAYER',
  },
  {
    id: 'w_void_cannon',
    kind: 'WEAPON',
    name: '星滅の魔導銃・アビスゼロ',
    flavor: '虚無の魔弾を撃ち出す禁忌の魔導器。魔法攻撃の極致。',
    price: 2200,
    atBonus: 10,
    mgBonus: 28,
    spBonus: 7,
    tier: 3,
    effect: 'MAGIC_BLADE',
  },
  {
    id: 'w_gungnir',
    kind: 'WEAPON',
    name: '神域の雷槍グングニル',
    flavor: '放てば必ず標的を貫く稲妻の神槍。装甲貫通の極み。',
    price: 2400,
    atBonus: 26,
    mgBonus: 10,
    spBonus: 10,
    tier: 3,
    effect: 'PIERCE_DF',
  },
  {
    id: 'w_apocalypse',
    kind: 'WEAPON',
    name: '終末の双剣アポカリプス',
    flavor: '光と闇の二振りが交差する時、全ての防御は意味を失う。',
    price: 2600,
    atBonus: 29,
    mgBonus: 10,
    spBonus: 12,
    tier: 3,
    effect: 'LIFESTEAL',
  },
  {
    id: 'w_eternity_rod',
    kind: 'WEAPON',
    name: '永劫回帰の賢者杖ウロボロス',
    flavor: '無限の魔力循環を体現する究極杖。魔力と速度を大幅に高める。',
    price: 2500,
    atBonus: 12,
    mgBonus: 32,
    spBonus: 9,
    tier: 3,
    effect: 'DARK_LORD_SLAYER',
  },
  {
    id: 'w_midas_sword',
    kind: 'WEAPON',
    name: '黄金の強欲剣・ミダス',
    flavor: '斬りつけた相手から輝きごと金貨を削り取る黄金魔剣。与ダメに応じてゴールドを奪う。',
    price: 1180,
    atBonus: 13,
    mgBonus: 4,
    spBonus: 5,
    tier: 2,
    effect: 'GOLD_STEAL',
  },
  {
    id: 'w_roulette_edge',
    kind: 'WEAPON',
    name: '賭博魔剣・ルーレットエッジ',
    flavor: '運命の歯車が斬撃ごとに回り、威力が0.5倍〜2.4倍まで激しく振れる博打剣。',
    price: 1220,
    atBonus: 15,
    mgBonus: 5,
    spBonus: 7,
    tier: 2,
    effect: 'GAMBLE_STRIKE',
  },
  {
    id: 'w_rebellion_blade',
    kind: 'WEAPON',
    name: '反逆の黒刃・リベリオン',
    flavor: '傷つくほど闘気が燃え上がる背水の魔剣。HPが減るほど攻撃力が最大+60%上昇。',
    price: 1350,
    atBonus: 16,
    mgBonus: 6,
    spBonus: 5,
    tier: 2,
    effect: 'UNDERDOG_POWER',
  },
  {
    id: 'w_ragnarok_star',
    kind: 'WEAPON',
    name: '万象破壊の星剣・ラグナロク',
    flavor: '防御貫通・会心強化・HP吸収の三拍子を備えた終末の覇王剣。',
    price: 2850,
    atBonus: 31,
    mgBonus: 16,
    spBonus: 12,
    tier: 3,
    effect: 'TRIPLE_BREAKER',
  },
];

export const ARMORS: ArmorItem[] = [
  {
    id: 'a_shadow_cloak',
    kind: 'ARMOR',
    name: '夜霧の黒外套',
    flavor: '闇夜に溶け込む漆黒のコート。軽くて動きやすい。',
    price: 320,
    dfBonus: 5,
    hpBonus: 12,
    mgBonus: 1,
    tier: 1,
    effect: 'EVADE_UP',
  },
  {
    id: 'a_crimson_mail',
    kind: 'ARMOR',
    name: '紅鉄の胸当て',
    flavor: '重厚な紅の鋼で造られた定番鎧。物理攻撃をしっかり防ぐ。',
    price: 380,
    dfBonus: 8,
    hpBonus: 18,
    mgBonus: 0,
    tier: 1,
    effect: 'NONE',
  },
  {
    id: 'a_astral_robe',
    kind: 'ARMOR',
    name: '星辰の魔導ローブ',
    flavor: '星糸で編まれた防具。魔法抵抗と魔力を同時に高める。',
    price: 420,
    dfBonus: 5,
    hpBonus: 14,
    mgBonus: 6,
    tier: 1,
    effect: 'MAGIC_GUARD',
  },
  {
    id: 'a_silver_brigandine',
    kind: 'ARMOR',
    name: '白銀の守護軽鎧',
    flavor: '聖銀を織り込んだ軽装鎧。バランスに優れた名品。',
    price: 480,
    dfBonus: 9,
    hpBonus: 20,
    mgBonus: 2,
    tier: 1,
    effect: 'CURSE_RESIST',
  },
  {
    id: 'a_abyss_coat',
    kind: 'ARMOR',
    name: '深淵龍の黒外套',
    flavor: '黒龍の鱗を縫い込んだ漆黒のロングコート。圧倒的威圧感を放つ。',
    price: 950,
    dfBonus: 14,
    hpBonus: 32,
    mgBonus: 6,
    tier: 2,
    effect: 'MAGIC_GUARD',
  },
  {
    id: 'a_aegis_plate',
    kind: 'ARMOR',
    name: '聖銀のイージス甲冑',
    flavor: '聖域の紋章が刻まれた白銀の重鎧。物理防御の要。',
    price: 1050,
    dfBonus: 19,
    hpBonus: 40,
    mgBonus: 2,
    tier: 2,
    effect: 'NONE',
  },
  {
    id: 'a_rose_dress',
    kind: 'ARMOR',
    name: '真紅の薔薇ドレスアーマー',
    flavor: '棘の呪紋を宿す優雅で危険な戦闘服。触れた敵に反撃傷を負わせる。',
    price: 1100,
    dfBonus: 15,
    hpBonus: 34,
    mgBonus: 7,
    tier: 2,
    effect: 'THORNS',
  },
  {
    id: 'a_thunder_haori',
    kind: 'ARMOR',
    name: '雷帝の魔導羽織',
    flavor: '蒼雷を帯びた疾風の羽織。敵の攻撃を見切りやすくなる。',
    price: 1080,
    dfBonus: 13,
    hpBonus: 30,
    mgBonus: 8,
    tier: 2,
    effect: 'EVADE_UP',
  },
  {
    id: 'a_void_mantle',
    kind: 'ARMOR',
    name: '虚無の結界マント',
    flavor: 'あらゆる呪いと異常を弾き返す異空間の織物。',
    price: 1200,
    dfBonus: 16,
    hpBonus: 36,
    mgBonus: 10,
    tier: 2,
    effect: 'CURSE_RESIST',
  },
  {
    id: 'a_phoenix_robe',
    kind: 'ARMOR',
    name: '不死鳥の紅蓮法衣',
    flavor: '炎の再生力を宿し、毎ターン微かに傷を癒やす伝説の衣。',
    price: 1950,
    dfBonus: 22,
    hpBonus: 55,
    mgBonus: 14,
    tier: 3,
    effect: 'REGEN',
  },
  {
    id: 'a_valhalla_armor',
    kind: 'ARMOR',
    name: '神域戦乙女の白銀鎧ヴァルハラ',
    flavor: '戦乙女が纏ったとされる光の重鎧。完璧な守りを約束する。',
    price: 2250,
    dfBonus: 30,
    hpBonus: 70,
    mgBonus: 8,
    tier: 3,
    effect: 'MAGIC_GUARD',
  },
  {
    id: 'a_demon_eclipse',
    kind: 'ARMOR',
    name: '蝕世の魔王外套エクリプス',
    flavor: '闇の王が纏う絶対の黒衣。近寄る者の体力を棘のように削る。',
    price: 2300,
    dfBonus: 26,
    hpBonus: 65,
    mgBonus: 16,
    tier: 3,
    effect: 'THORNS',
  },
  {
    id: 'a_celestial_cloak',
    kind: 'ARMOR',
    name: '天翔る星天の外套セレスティア',
    flavor: '星々の加護を受けた究極の軽装。高い回避と再生力を誇る。',
    price: 2150,
    dfBonus: 24,
    hpBonus: 58,
    mgBonus: 15,
    tier: 3,
    effect: 'EVADE_UP',
  },
  {
    id: 'a_genesis_aegis',
    kind: 'ARMOR',
    name: '創世の絶対神鎧ジェネシス',
    flavor: '世界創世の輝きを纏う究極の鎧。あらゆる災厄を退ける。',
    price: 2600,
    dfBonus: 34,
    hpBonus: 85,
    mgBonus: 15,
    tier: 3,
    effect: 'REGEN',
  },
  {
    id: 'a_eldorado_plate',
    kind: 'ARMOR',
    name: '黄金騎士の成金鎧・エルドラド',
    flavor: '攻撃を受けるたび魔法保険が発動し、自動で +60G の補償金が懐に入る豪華な重鎧。',
    price: 1120,
    dfBonus: 15,
    hpBonus: 34,
    mgBonus: 4,
    tier: 2,
    effect: 'GOLD_GUARD',
  },
  {
    id: 'a_reflector_coat',
    kind: 'ARMOR',
    name: '鏡界の反射外套・リフレクター',
    flavor: '敵の攻撃を受け流して倍返しする鏡面魔装。カウンター＆障壁の反撃威力が+45%。',
    price: 2050,
    dfBonus: 23,
    hpBonus: 54,
    mgBonus: 14,
    tier: 3,
    effect: 'COUNTER_BOOST',
  },
];

export const ATTACK_SPELLS: AttackSpell[] = [
  {
    id: 'as_hell_flame',
    kind: 'ATTACK_SPELL',
    name: 'ヘル・フレイム',
    flavor: '地獄の業火を呼び出し、標的を焼き尽くす初級暗黒炎魔法。',
    price: 300,
    power: 18,
    tier: 1,
  },
  {
    id: 'as_thunder_judge',
    kind: 'ATTACK_SPELL',
    name: 'サンダー・ジャッジメント',
    flavor: '天より蒼き裁きの雷を落とす高威力の雷撃魔法。',
    price: 420,
    power: 23,
    tier: 1,
  },
  {
    id: 'as_soul_drain',
    kind: 'ATTACK_SPELL',
    name: 'ソウル・ドレイン',
    flavor: '相手の生命精気を吸い取り、自身のHPを回復する禁術。',
    price: 680,
    power: 22,
    tier: 2,
    lifestealRatio: 0.45,
  },
  {
    id: 'as_cocytus',
    kind: 'ATTACK_SPELL',
    name: '絶対零度コキュートス',
    flavor: '空間ごと氷結させ、魂の芯まで凍らせる氷獄の魔術。',
    price: 850,
    power: 30,
    tier: 2,
  },
  {
    id: 'as_dimension_slash',
    kind: 'ATTACK_SPELL',
    name: 'ディメンション・スラッシュ',
    flavor: '次元そのものを斬り裂き、防御結界の一部を無視して斬る秘術。',
    price: 1100,
    power: 33,
    tier: 2,
    ignoreBarrier: true,
  },
  {
    id: 'as_blood_nova',
    kind: 'ATTACK_SPELL',
    name: 'ブラッド・ノヴァ',
    flavor: '真紅の魔力球を爆発させ、敵の精気を根こそぎ奪う吸血奥義。',
    price: 1450,
    power: 38,
    tier: 3,
    lifestealRatio: 0.35,
  },
  {
    id: 'as_abyss_megido',
    kind: 'ATTACK_SPELL',
    name: 'アビス・メギド',
    flavor: '深淵より放たれる終末の光柱。戦場を焦土と化す最上級魔法。',
    price: 1800,
    power: 48,
    tier: 3,
  },
  {
    id: 'as_eclipse_ray',
    kind: 'ATTACK_SPELL',
    name: 'エクリプス・レイ',
    flavor: '日蝕の闇と星光を収束し、あらゆる障壁を貫く究極殲滅魔法。',
    price: 2100,
    power: 46,
    tier: 3,
    ignoreBarrier: true,
  },
  {
    id: 'as_gravity_zero',
    kind: 'ATTACK_SPELL',
    name: '黒星崩壊・グラビティゼロ',
    flavor: '重力特異点を呼び出し、相手の現在HPの22%を追加で削る割合破壊魔法。',
    price: 980,
    power: 24,
    tier: 2,
    effect: 'GRAVITY',
  },
  {
    id: 'as_money_meteor',
    kind: 'ATTACK_SPELL',
    name: '黄金流星・マネーメテオ',
    flavor: '所持金から最大150Gを魔力触媒として砕き、莫大な黄金流星群を降らせる豪奢魔法。',
    price: 1050,
    power: 28,
    tier: 2,
    effect: 'MONEY_METEOR',
  },
  {
    id: 'as_judgement_end',
    kind: 'ATTACK_SPELL',
    name: '終末裁定・ジャッジメントエンド',
    flavor: '星の裁きで相手の守りを断ち切り、防御を半減させて叩き込む究極神罰。',
    price: 2350,
    power: 52,
    tier: 3,
    ignoreBarrier: true,
    effect: 'JUDGEMENT',
  },
];

export const DEFENSE_SPELLS: DefenseSpell[] = [
  {
    id: 'ds_arc_barrier',
    kind: 'DEFENSE_SPELL',
    name: 'アーク・バリア',
    flavor: '光の魔法陣を展開し、飛来する呪文の威力を大きく減衰する。',
    price: 280,
    reductionRatio: 0.65,
    reflectRatio: 0.15,
    tier: 1,
  },
  {
    id: 'ds_void_veil',
    kind: 'DEFENSE_SPELL',
    name: '虚無の帳',
    flavor: '虚無の霧を纏い、攻撃魔法の魔力を空間の彼方へ霧散させる。',
    price: 550,
    reductionRatio: 0.72,
    reflectRatio: 0.2,
    tier: 2,
  },
  {
    id: 'ds_reflect_mirror',
    kind: 'DEFENSE_SPELL',
    name: 'リフレクト・ミラー',
    flavor: '鏡面の魔導結界を展開し、敵の攻撃魔法を鋭く跳ね返す。',
    price: 820,
    reductionRatio: 0.7,
    reflectRatio: 0.45,
    tier: 2,
  },
  {
    id: 'ds_sanctuary_echo',
    kind: 'DEFENSE_SPELL',
    name: '聖域の残響',
    flavor: '聖域の波動でほぼ全ての魔法ダメージを無効化する上級結界。',
    price: 1150,
    reductionRatio: 0.82,
    reflectRatio: 0.3,
    tier: 2,
  },
  {
    id: 'ds_aegis_wall',
    kind: 'DEFENSE_SPELL',
    name: 'イージス・ウォール',
    flavor: '神盾の名を冠する絶対障壁。反撃の魔力反射も強烈。',
    price: 1500,
    reductionRatio: 0.85,
    reflectRatio: 0.5,
    tier: 3,
  },
  {
    id: 'ds_astral_veil',
    kind: 'DEFENSE_SPELL',
    name: 'アストラル・ベール',
    flavor: '星界のカーテンが術者を守り、放たれた呪文を倍近い勢いで返す。',
    price: 1900,
    reductionRatio: 0.88,
    reflectRatio: 0.65,
    tier: 3,
  },
  {
    id: 'ds_reverse_mirror',
    kind: 'DEFENSE_SPELL',
    name: '因果逆転・リバースミラー',
    flavor: '受けた呪文エネルギーを高確率で相手側へそのまま突き返す反転結界。',
    price: 920,
    reductionRatio: 0.55,
    reflectRatio: 0.5,
    tier: 2,
  },
  {
    id: 'ds_abyss_eater',
    kind: 'DEFENSE_SPELL',
    name: '虚無吸収・アビスイーター',
    flavor: '防いだ魔法ダメージの70%を自身の生命力として吸収・回復する禁断障壁。',
    price: 1750,
    reductionRatio: 0.65,
    reflectRatio: 0.1,
    absorbHealRatio: 0.7,
    tier: 3,
  },
];

export const FIELD_SPELLS: FieldSpell[] = [
  {
    id: 'fs_meteo_inferno',
    kind: 'FIELD_SPELL',
    name: 'メテオ・インフェルノ',
    flavor: '指定したライバルの頭上に隕石を落とし、大ダメージを与える。',
    price: 450,
    effect: 'DAMAGE',
    power: 35,
    needsTargetPlayer: true,
  },
  {
    id: 'fs_abyss_curse',
    kind: 'FIELD_SPELL',
    name: 'アビス・カース',
    flavor: '対象の店舗1軒を3ターン呪い、通行料半減＆エリア株価を下落させる。',
    price: 400,
    effect: 'CURSE_SHOP',
    power: 3,
    needsTargetTile: true,
  },
  {
    id: 'fs_gravity_bind',
    kind: 'FIELD_SPELL',
    name: 'グラビティ・バインド',
    flavor: '超重力の鎖で対象を縛り、2ターンの間ダイスを最大2歩に制限する。',
    price: 380,
    effect: 'BIND_DICE',
    power: 2,
    needsTargetPlayer: true,
  },
  {
    id: 'fs_insider_mirage',
    kind: 'FIELD_SPELL',
    name: 'インサイダー・ミラージュ',
    flavor: '光の幻影で市場を沸かせ、指定エリアの株価を+12G急騰させる。',
    price: 550,
    effect: 'STOCK_BOOM',
    power: 12,
    needsTargetArea: true,
  },
  {
    id: 'fs_black_crash',
    kind: 'FIELD_SPELL',
    name: 'ブラック・クラッシュ',
    flavor: '暗黒の風説を流し、指定エリアの株価を-12G急落させる。',
    price: 520,
    effect: 'STOCK_CRASH',
    power: 12,
    needsTargetArea: true,
  },
  {
    id: 'fs_shadow_steal',
    kind: 'FIELD_SPELL',
    name: 'シャドウ・スティール',
    flavor: '影の使い魔を放ち、遠距離から相手のアイテムを1つ奪う。',
    price: 480,
    effect: 'STEAL_ITEM',
    power: 1,
    needsTargetPlayer: true,
  },
  {
    id: 'fs_chaos_teleport',
    kind: 'FIELD_SPELL',
    name: 'カオス・テレポ',
    flavor: '空間をねじ曲げ、指定プレイヤーをランダムなマスへ強制転移させる。',
    price: 420,
    effect: 'TELEPORT_RANDOM',
    power: 1,
    needsTargetPlayer: true,
  },
  {
    id: 'fs_drain_mist',
    kind: 'FIELD_SPELL',
    name: 'ドレイン・ミスト',
    flavor: '黄金の霧で相手の所持金の12%を吸い取り、自分の懐へ収める。',
    price: 600,
    effect: 'DRAIN_CASH',
    power: 12,
    needsTargetPlayer: true,
  },
  {
    id: 'fs_seal_chain',
    kind: 'FIELD_SPELL',
    name: 'シール・チェイン',
    flavor: '封魔の鎖で相手のHPを削り、さらに身代わり結界も剥ぎ取る。',
    price: 500,
    effect: 'SEAL_MAGIC',
    power: 25,
    needsTargetPlayer: true,
  },
  {
    id: 'fs_dispel_light',
    kind: 'FIELD_SPELL',
    name: 'ディスペル・ライト',
    flavor: '聖なる光で自身のダイス制限・恥ずかしい称号・自店舗の呪いを全て解除する。',
    price: 350,
    effect: 'DISPEL_SELF',
    power: 1,
  },
  {
    id: 'fs_position_swap',
    kind: 'FIELD_SPELL',
    name: '空間転移・ポジションスワップ',
    flavor: '指定した他プレイヤーと自分のマス位置を強制的に入れ替える戦略魔術。',
    price: 520,
    effect: 'SWAP_POSITION',
    power: 1,
    needsTargetPlayer: true,
  },
  {
    id: 'fs_tax_storm',
    kind: 'FIELD_SPELL',
    name: '強制決算・タックスストーム',
    flavor: '現在の総資産トップの懐から所持金12%（上限600G）を強制徴収して奪う。',
    price: 580,
    effect: 'TAX_STORM',
    power: 12,
  },
  {
    id: 'fs_chrono_dice',
    kind: 'FIELD_SPELL',
    name: '運命改変・クロノダイス',
    flavor: '時の理を書き換え、このターンの出目をすべて最大値（6または8）に固定する！',
    price: 490,
    effect: 'MAX_DICE',
    power: 1,
  },
];

export const FIELD_ITEMS: FieldItem[] = [
  {
    id: 'it_twin_dice',
    kind: 'FIELD_ITEM',
    name: '双星ダイス',
    flavor: 'このターンのサイコロを2個振れるようになる魔導具。',
    price: 220,
    effect: 'DOUBLE_DICE',
  },
  {
    id: 'it_triple_dice',
    kind: 'FIELD_ITEM',
    name: '三界ダイス',
    flavor: 'このターンのサイコロを3個振れる究極の加速ダイス。',
    price: 420,
    effect: 'TRIPLE_DICE',
  },
  {
    id: 'it_dimension_key',
    kind: 'FIELD_ITEM',
    name: '次元の鍵',
    flavor: '選んだ任意のマスへ即座にワープし、そこからターンを行動する。',
    price: 650,
    effect: 'WARP_ANY_SHOP',
    needsTargetTile: true,
  },
  {
    id: 'it_elixir',
    kind: 'FIELD_ITEM',
    name: '神薬エリクサー',
    flavor: '黄金の霊薬。自身のHPを瞬時に全回復する。',
    price: 250,
    effect: 'HEAL_FULL',
  },
  {
    id: 'it_holy_drop',
    kind: 'FIELD_ITEM',
    name: '聖浄の雫',
    flavor: '自分のすべての店舗の呪いと自身のデバフを浄化する。',
    price: 300,
    effect: 'CURE_CURSE',
  },
  {
    id: 'it_scapegoat',
    kind: 'FIELD_ITEM',
    name: '身代わり人形',
    flavor: '他プレイヤーのフィールド妨害魔法を1回自動で無効化する護符。',
    price: 340,
    effect: 'SHIELD',
  },
  {
    id: 'it_investor_ticket',
    kind: 'FIELD_ITEM',
    name: '投資家の優待券',
    flavor: '次の店舗増資を半額で行えるようになる黄金の特別券。',
    price: 480,
    effect: 'STOCK_COUPON',
  },
  {
    id: 'it_lucky_coin',
    kind: 'FIELD_ITEM',
    name: '幸運の古金貨',
    flavor: '使用すると即座に350Gの臨時ボーナスを獲得する。',
    price: 200,
    effect: 'LUCKY_COIN',
  },
  {
    id: 'it_smoke_bomb',
    kind: 'FIELD_ITEM',
    name: '忍法・煙玉',
    flavor: '自身に付いたダイス制限や恥ずかしい二つ名を即座に消す。',
    price: 180,
    effect: 'SMOKE_BOMB',
  },
  {
    id: 'it_exp_crystal',
    kind: 'FIELD_ITEM',
    name: '蒼穹の経験結晶',
    flavor: '凝縮された戦闘経験の結晶。使用すると即座にEXPを120獲得。',
    price: 450,
    effect: 'EXP_CRYSTAL',
  },
];

export const ALL_CATALOG_ITEMS: EquipmentOrSpell[] = [
  ...WEAPONS,
  ...ARMORS,
  ...ATTACK_SPELLS,
  ...DEFENSE_SPELLS,
  ...FIELD_SPELLS,
  ...FIELD_ITEMS,
];

export const ITEM_BY_ID: Record<string, EquipmentOrSpell> = Object.fromEntries(
  ALL_CATALOG_ITEMS.map((item) => [item.id, item]),
);

export function getWeapon(id: string | null): WeaponItem | null {
  if (!id) return null;
  const item = ITEM_BY_ID[id];
  return item && item.kind === 'WEAPON' ? item : null;
}

export function getArmor(id: string | null): ArmorItem | null {
  if (!id) return null;
  const item = ITEM_BY_ID[id];
  return item && item.kind === 'ARMOR' ? item : null;
}

export function getAttackSpell(id: string | null): AttackSpell | null {
  if (!id) return null;
  const item = ITEM_BY_ID[id];
  return item && item.kind === 'ATTACK_SPELL' ? item : null;
}

export function getDefenseSpell(id: string | null): DefenseSpell | null {
  if (!id) return null;
  const item = ITEM_BY_ID[id];
  return item && item.kind === 'DEFENSE_SPELL' ? item : null;
}

export function getFieldSpell(id: string): FieldSpell | null {
  const item = ITEM_BY_ID[id];
  return item && item.kind === 'FIELD_SPELL' ? item : null;
}

export function getFieldItem(id: string): FieldItem | null {
  const item = ITEM_BY_ID[id];
  return item && item.kind === 'FIELD_ITEM' ? item : null;
}

export function getEquipmentSpecialBadge(item: EquipmentOrSpell): string | null {
  if (item.kind === 'WEAPON') {
    switch (item.effect) {
      case 'CRIT_BOOST':
        return '会心率UP';
      case 'LIFESTEAL':
        return '与ダメHP吸収';
      case 'PIERCE_DF':
        return '防御貫通';
      case 'MAGIC_BLADE':
        return '魔力剣撃';
      case 'DARK_LORD_SLAYER':
        return '対魔王特効';
      case 'GOLD_STEAL':
        return '攻撃時G強奪';
      case 'GAMBLE_STRIKE':
        return '威力0.5〜2.4倍博打';
      case 'UNDERDOG_POWER':
        return '瀕死ほど火力+60%';
      case 'TRIPLE_BREAKER':
        return '貫通+会心+吸収';
      default:
        return null;
    }
  }
  if (item.kind === 'ARMOR') {
    switch (item.effect) {
      case 'THORNS':
        return '棘反撃';
      case 'MAGIC_GUARD':
        return '魔法耐性';
      case 'EVADE_UP':
        return '回避率UP';
      case 'REGEN':
        return '毎ターン再生';
      case 'CURSE_RESIST':
        return '呪い耐性';
      case 'GOLD_GUARD':
        return '被弾で+60G保険';
      case 'COUNTER_BOOST':
        return '反撃威力+45%';
      default:
        return null;
    }
  }
  if (item.kind === 'ATTACK_SPELL') {
    if (item.effect === 'GRAVITY') return 'HP22%割合追加';
    if (item.effect === 'MONEY_METEOR') return '金貨触媒で超火力';
    if (item.effect === 'JUDGEMENT') return '障壁貫通・防御半減';
    if (item.lifestealRatio) return `吸収${Math.round(item.lifestealRatio * 100)}%`;
    if (item.ignoreBarrier) return '障壁貫通';
    return null;
  }
  if (item.kind === 'DEFENSE_SPELL') {
    if (item.absorbHealRatio) return `防いだ${Math.round(item.absorbHealRatio * 100)}%回復`;
    if (item.reflectRatio >= 0.45) return `反射${Math.round(item.reflectRatio * 100)}%`;
    return null;
  }
  return null;
}

export function getItemRarity(item: EquipmentOrSpell): {
  rarity: ItemRarity;
  label: string;
  badgeClass: string;
  borderClass: string;
} {
  let rarity: ItemRarity = 'N';

  if (
    item.kind === 'WEAPON' ||
    item.kind === 'ARMOR' ||
    item.kind === 'ATTACK_SPELL' ||
    item.kind === 'DEFENSE_SPELL'
  ) {
    if (
      item.price >= 2450 ||
      item.id === 'as_judgement_end' ||
      item.id === 'ds_astral_veil'
    ) {
      rarity = 'UR';
    } else if (item.tier === 3) {
      rarity = 'SSR';
    } else if (
      item.tier === 2 &&
      (item.price >= 1050 ||
        ('effect' in item && Boolean(item.effect) && item.effect !== 'NONE') ||
        ('absorbHealRatio' in item && Boolean(item.absorbHealRatio)) ||
        ('reflectRatio' in item && item.reflectRatio >= 0.45) ||
        ('ignoreBarrier' in item && Boolean(item.ignoreBarrier)))
    ) {
      rarity = 'SR';
    } else if (item.tier === 2 || item.price >= 420) {
      rarity = 'R';
    } else {
      rarity = 'N';
    }
  } else {
    if (item.price >= 550) {
      rarity = 'SR';
    } else if (item.price >= 350) {
      rarity = 'R';
    } else {
      rarity = 'N';
    }
  }

  switch (rarity) {
    case 'UR':
      return {
        rarity,
        label: 'UR',
        badgeClass:
          'bg-gradient-to-r from-rose-500 via-amber-300 to-yellow-400 text-slate-950 border border-white/80 shadow',
        borderClass: 'border-amber-300',
      };
    case 'SSR':
      return {
        rarity,
        label: 'SSR',
        badgeClass: 'bg-amber-400 text-slate-950 border border-amber-200 shadow-sm',
        borderClass: 'border-amber-400/80',
      };
    case 'SR':
      return {
        rarity,
        label: 'SR',
        badgeClass: 'bg-purple-600 text-white border border-purple-300/70',
        borderClass: 'border-purple-400/70',
      };
    case 'R':
      return {
        rarity,
        label: 'R',
        badgeClass: 'bg-sky-600 text-white border border-sky-300/70',
        borderClass: 'border-sky-400/60',
      };
    default:
      return {
        rarity: 'N',
        label: 'N',
        badgeClass: 'bg-slate-600 text-slate-100 border border-slate-400/50',
        borderClass: 'border-slate-600',
      };
  }
}
